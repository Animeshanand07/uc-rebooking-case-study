import json, csv, os
D = os.path.dirname(os.path.abspath(__file__)) + '/../'
R = json.load(open(D+'out/results.json'))
T, C = R['themes'], R['cats']
def w(name, header, rows):
    with open(D+'data/'+name, 'w', newline='') as f:
        x = csv.writer(f); x.writerow(header); x.writerows(rows)
# theme prevalence under each weighting
th = sorted(T, key=lambda t: -R['prev']['recent'].get(t, 0))
w('themes.csv', ['theme','label','driver','lever','as_sampled','recent_mix','lifetime_mix'],
  [[t, T[t], R['driver'][t], R['lever'][t]] + [round(R['prev'][k].get(t,0)*100,1) for k in ['raw','recent','lifetime']] for t in th if t!='OTH'])
w('opportunities.csv', ['rank','area','prev_recent','prev_lifetime','share_lapsing','share_loyal_at_risk','churn_link','solvable','score','note'],
  [[i+1, o['name'], round(o['prev_recent']*100,1), round(o['prev_lifetime']*100,1), round(o['share_lapsing']*100,1),
    round(o['share_loyal_at_risk']*100,1), o['churn_link'], o['solvable'], round(o['score']*1000,1), o['note']] for i,o in enumerate(R['opps'])])
rows = []
for c, v in R['cat_theme'].items():
    for t, s in v['themes'].items(): rows.append([c, C[c], v['n'], t, T[t], round(s*100,1)])
w('category_themes.csv', ['cat','category','n','theme','label','share'], rows)
rows = []
for seg, lab in [('returners','Returners (say they keep booking / regular users)'),('lapsing','Lapsing (say they stopped, or show an alternative)'),
                 ('loyal_at_risk','Loyal but at risk (regular users now negative)'),('happy_nonreturn','4-5 star, no stated return')]:
    for t, s in R[seg]['dist'].items(): rows.append([seg, lab, R[seg]['n'], t, T[t], round(s*100,1)])
w('segments.csv', ['segment','segment_label','n','theme','label','share'], rows)
w('silent_churn_signals.csv', ['signal','s1','s2','s3','s4','s5','total','per_1000'],
  [[k]+v+[sum(v), round(sum(v)/R['full_n']*1000,1)] for k,v in R['keyword'].items()])
w('rating_mix.csv', ['source','s1','s2','s3','s4','s5','n','share_1star'],
  [['Play Store, all-time ratings', *[R['lifetime'][str(s)] for s in range(1,6)]],
   ['Play Store, 2,040 newest reviews (30 Oct-6 Dec 2026)', *[R['recent'][str(s)] for s in range(1,6)]],
   ['Play Store, 3,018 reviews collected', *[R['corpus_stars'][str(s)] for s in range(1,6)]],
   ['Trustpilot, 250 reviews (1.2 score; first 3 pages read)', 69,2,0,0,1]])
# fill n & share
rows = list(csv.reader(open(D+'data/rating_mix.csv')))
for r in rows[1:]:
    n = sum(int(x) for x in r[1:6]); r[6:] = [n, round(int(r[1])/n*100,1)]
w('rating_mix.csv', rows[0], rows[1:])
alt = R['alt']
w('alternatives.csv', ['kind','category','n'],
  [['Local technician / direct', C[c], n] for c,n in R['alt_local'].items()] + [['Competitor app', C[c], n] for c,n in R['alt_app'].items()])
print(open(D+'data/opportunities.csv').read()); print(open(D+'data/rating_mix.csv').read())
