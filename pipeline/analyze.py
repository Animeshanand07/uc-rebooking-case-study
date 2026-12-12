"""Stage 3+4 of the UC discovery engine: bias correction, theme/driver aggregation, opportunity scoring.
Input: labels/b1..b3.csv (Claude labels for the 420-review stratified Play Store sample, in sample order),
       labels/tp.csv (Trustpilot), constants for the full-corpus keyword pass and the public rating mix."""
import csv, json, collections, os
D = os.path.dirname(os.path.abspath(__file__)) + '/../'

# ---- sample design (order of rows in b1..b3) ----
BLOCKS = [(1,110,55),(2,60,30),(3,70,28),(4,70,13),(5,110,36)]  # star, n, n_signal (signal-rich first)
rows = []
for f in ['b1','b2','b3']:
    rows += list(csv.reader(open(D+f'labels/{f}.csv')))
assert len(rows) == 420
i = 0
for star, n, nsig in BLOCKS:
    for k in range(n):
        rows[i] = dict(zip(['id','cat','sent','ret','user','theme','alt'], rows[i]))
        rows[i].update(star=star, stratum='signal' if k < nsig else 'random', src='playstore'); i += 1
tp = [dict(zip(['id','cat','star','sent','ret','user','theme','alt'], r)) for r in csv.reader(open(D+'labels/tp.csv'))]
for r in tp: r['star'] = int(r['star']); r['src'] = 'trustpilot'
rows = [r for r in rows if r['cat'] not in ('PRT','OOS')]
tp = [r for r in tp if r['cat'] not in ('PRT','OOS')]

THEMES = {
 'REL':'Booking reliability (cancel / no-show / reschedule)','SUP':'Support unreachable (AI bot, no human)',
 'PRC':'Price, fees & surge','QLT':'Workmanship / competence','UPS':'Upselling & over-diagnosis',
 'WAR':'Fix did not last / warranty friction','SCOPE':'Unclear scope (what is included)','PKG':'Prepaid pack unusable',
 'DMG':'Damage / safety','APP':'App bugs & UX','PRO':'Can\'t get the same professional again',
 'OFF':'Went to local / direct provider','CMP':'Switched to a competitor app','NEED':'Need-driven / backup use',
 'ROUT':'Planned / recurring use','TRU':'Trust & peace of mind','CNV':'Convenience / one-stop','GOOD':'Good professional / job',
 'OTH':'Other'}
CATS = {'CL':'Cleaning & pest','AP':'Appliance repair & AC','RP':'Plumbing / electrical / carpentry','BE':'Salon, spa & massage',
        'PA':'Painting','IH':'InstaHelp (excluded from anchor)','NV':'Native products','GEN':'Not specified'}
DRIVER = {t:'Choose' for t in THEMES}
DRIVER.update(NEED='Need', ROUT='Remember', OTH='—')
# customer-side lever each theme maps to (brief forbids pricing / pro-management changes)
LEVER = {'WAR':'Post-service confidence','UPS':'Post-service confidence','SCOPE':'Post-service confidence',
         'PRO':'Continuity with a trusted pro','OFF':'Cross-category trust','CMP':'Ops: availability','REL':'Ops: availability',
         'PKG':'Ops: availability','SUP':'Ops: support','PRC':'Pricing (out of scope)','QLT':'Ops: quality','DMG':'Ops: quality',
         'APP':'App quality','NEED':'Need recognition & timing','ROUT':'Need recognition & timing','TRU':'+ Strength','CNV':'+ Strength','GOOD':'+ Strength','OTH':'—'}

# ---- bias correction 1: complainer over-representation ----
LIFETIME = {5:1853934,4:200638,3:24073,2:8667,1:60579}      # Play Store public rating histogram, 7 Dec 2026
RECENT   = {1:630,2:58,3:86,4:139,5:1127}                   # star mix of the 2,040 newest reviews (30 Oct-6 Dec 2026)
def share(d): t=sum(d.values()); return {k:v/t for k,v in d.items()}
W_LIFE, W_REC = share(LIFETIME), share(RECENT)
rand = [r for r in rows if r['stratum']=='random']
def prevalence(pool, weights, key='theme'):
    out = collections.defaultdict(float)
    for s in range(1,6):
        g = [r for r in pool if r['star']==s]
        if not g: continue
        c = collections.Counter(r[key] for r in g)
        for t,v in c.items(): out[t] += weights[s]*v/len(g)
    return dict(out)
raw_w = share(collections.Counter(r['star'] for r in rand))
prev = {'raw': prevalence(rand, {s:1/5 for s in range(1,6)}), # equal-star (as sampled)
        'complaint_site': prevalence(rand, share({1:69,2:2,3:0.0001,4:0.0001,5:1})),
        'recent': prevalence(rand, W_REC), 'lifetime': prevalence(rand, W_LIFE)}

# ---- returners vs non-returners (all labelled rows incl. signal stratum) ----
allr = rows + tp
returners = [r for r in allr if r['ret']=='Y' or r['user']=='R']
lapsing = [r for r in allr if r['ret']=='N' or r['alt']=='1']
loyal_at_risk = [r for r in allr if r['user']=='R' and (r['ret']=='N' or r['alt']=='1' or r['sent']=='N')]
happy_nonreturn = [r for r in allr if r['star']>=4 and r['ret']!='Y' and r['sent']!='P']
def dist(pool, key='theme'):
    c = collections.Counter(r[key] for r in pool); n=len(pool)
    return {k: round(v/n,3) for k,v in c.most_common()}

# ---- category x theme (core categories only; InstaHelp & Native reported separately) ----
cat_theme = {}
for c in CATS:
    g = [r for r in allr if r['cat']==c]
    if len(g) >= 8: cat_theme[c] = {'n':len(g), 'themes':dist(g)}

# ---- silent-churn proxies from the full 3,018-review keyword pass (browser stage 1) ----
FULL_N = 3018
KEYWORD = {  # counts by star 1..5
 'Mentions going to a local / direct provider':[38,4,5,1,1], 'Names a competitor app or "other apps"':[75,5,3,2,3],
 'Says they will stop / uninstall':[59,0,0,2,0], 'Says it was their first / only booking':[19,1,3,1,8],
 'Wants the same professional again':[16,4,2,0,0], 'Mentions reminders / due dates / next service':[56,4,2,1,1],
 'Describes themselves as a repeat / regular user':[255,19,19,7,24]}
CORPUS_STARS = {1:1427,2:127,3:136,4:169,5:1159}

# ---- opportunity scoring ----
# prevalence = lifetime-weighted share in random stratum + recent-weighted (avg), churn_link = share among lapsing / share overall,
# solvable = can a customer-side product move it without pricing / pro-management changes (0-1, analyst judgement, documented)
def themes_share(pool, ts): return sum(1 for r in pool if r['theme'] in ts)/max(1,len(pool))
OPPS = [
 ('Post-service confidence: "Was it fixed right, at a fair price, and what if it comes back?"', ['WAR','UPS','SCOPE'], 0.9,
  'Customer can be told what was done, what parts typically cost, and how to use the warranty, without touching price or pro rules.'),
 ('Cross-category trust: "Good for cleaning, I go local for repairs"', ['OFF'], 0.7,
  'Trust earned in one category does not transfer; repairs/appliances leak to the local technician.'),
 ('Continuity: rebooking a professional they already trust', ['PRO'], 0.5,
  'Customer-side memory of "my pro" is possible; availability itself is supply-side.'),
 ('Need recognition & timing: knowing when the next service is due', ['NEED','ROUT'], 0.9,
  'Almost invisible in reviews (silent-churn bias); management calls frequency the core lever. Must be validated in interviews.'),
 ('Booking reliability (cancellations, no-shows, unusable packs)', ['REL','PKG','CMP'], 0.2,
  'Biggest complaint, but fixing it is supply/ops (pro management), outside the brief.'),
 ('Support access (AI bot, no human)', ['SUP'], 0.3, 'Ops decision; a customer-side tool can only route people better.'),
 ('Price & fees', ['PRC'], 0.1, 'Explicitly out of scope (no pricing changes).'),
]
opps = []
for name, ts, solv, note in OPPS:
    pl = sum(prev['lifetime'].get(t,0) for t in ts); pr = sum(prev['recent'].get(t,0) for t in ts)
    base = themes_share(allr, ts); lap = themes_share(lapsing, ts); loy = themes_share(loyal_at_risk, ts)
    link = (lap/base) if base else 0
    score = ((pl+pr)/2) * (0.5+min(link,2)/2) * solv
    opps.append(dict(name=name, themes=ts, prev_lifetime=round(pl,3), prev_recent=round(pr,3), share_all=round(base,3),
                     share_lapsing=round(lap,3), share_loyal_at_risk=round(loy,3), churn_link=round(link,2), solvable=solv,
                     score=round(score,4), note=note))
opps.sort(key=lambda o:-o['score'])

# ---- category split of post-service confidence & off-platform ----
psc = {c: round(sum(1 for r in allr if r['cat']==c and r['theme'] in ('WAR','UPS','SCOPE','OFF'))/max(1,sum(1 for r in allr if r['cat']==c)),3)
       for c in ['AP','RP','CL','BE','IH']}

out = dict(n_labelled=len(allr), n_play=len(rows), n_tp=len(tp), n_random=len(rand), themes=THEMES, cats=CATS, driver=DRIVER, lever=LEVER,
           prev=prev, returners=dict(n=len(returners), dist=dist(returners)), lapsing=dict(n=len(lapsing), dist=dist(lapsing)),
           loyal_at_risk=dict(n=len(loyal_at_risk), dist=dist(loyal_at_risk)), happy_nonreturn=dict(n=len(happy_nonreturn), dist=dist(happy_nonreturn)),
           cat_theme=cat_theme, keyword=KEYWORD, corpus_stars=CORPUS_STARS, full_n=FULL_N, lifetime=LIFETIME, recent=RECENT,
           opps=opps, psc_by_cat=psc,
           user_mix=dict(collections.Counter(r['user'] for r in allr)), ret_mix=dict(collections.Counter(r['ret'] for r in allr)),
           driver_mix={k: round(sum(v for t,v in prev['lifetime'].items() if DRIVER.get(t)==k),3) for k in ['Need','Remember','Choose','—']},
           driver_mix_recent={k: round(sum(v for t,v in prev['recent'].items() if DRIVER.get(t)==k),3) for k in ['Need','Remember','Choose','—']})
json.dump(out, open(D+'out/results.json','w'), indent=1)
print(json.dumps({k:out[k] for k in ['n_labelled','n_random','driver_mix','driver_mix_recent','user_mix','ret_mix','psc_by_cat']}, indent=0))
for o in opps: print(round(o['score'],4), o['prev_lifetime'], o['prev_recent'], o['churn_link'], o['share_loyal_at_risk'], o['name'][:60])
print('lifetime', {k:round(v,3) for k,v in sorted(prev['lifetime'].items(), key=lambda x:-x[1])})
print('recent', {k:round(v,3) for k,v in sorted(prev['recent'].items(), key=lambda x:-x[1])})
print('raw', {k:round(v,3) for k,v in sorted(prev['raw'].items(), key=lambda x:-x[1])})
print('returners', out['returners']); print('lapsing', out['lapsing']); print('loyal_at_risk', out['loyal_at_risk'])
print('happy_nonreturn', out['happy_nonreturn'])
for c,v in cat_theme.items(): print(c, v['n'], list(v['themes'].items())[:5])

# ---- what precedes going elsewhere (rows with an off-platform / competitor / one-time signal) ----
alt = [r for r in allr if r['alt']=='1']
out['alt'] = dict(n=len(alt), by_theme=dict(collections.Counter(r['theme'] for r in alt).most_common()),
                  by_cat=dict(collections.Counter(r['cat'] for r in alt).most_common()))
# where alternatives are local providers vs competitor apps
out['alt_local'] = dict(collections.Counter(r['cat'] for r in alt if r['theme'] in ('OFF','PRC','UPS','WAR','QLT')).most_common())
out['alt_app'] = dict(collections.Counter(r['cat'] for r in alt if r['theme']=='CMP').most_common())
json.dump(out, open(D+'out/results.json','w'), indent=1)
print('ALT', out['alt'], out['alt_local'], out['alt_app'])
