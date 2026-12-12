"""Optional Stage 1b: Reddit (blocked from the build environment; run locally). Uses public JSON search, no login."""
import csv, time, requests
SUBS = ['india','bangalore','mumbai','delhi','pune','hyderabad','chennai','gurgaon','noida','IndianHomeowners']
H = {'User-Agent': 'uc-discovery-research/0.1'}
rows = []
for s in SUBS:
    url = f'https://www.reddit.com/r/{s}/search.json?q=%22urban%20company%22%20OR%20urbanclap&restrict_sr=1&limit=100&sort=relevance&t=all'
    for p in requests.get(url, headers=H, timeout=20).json().get('data', {}).get('children', []):
        d = p['data']; rows.append(dict(id='R'+d['id'], sub=s, title=d['title'], text=d.get('selftext','')[:2000], score=d['score'], url='https://reddit.com'+d['permalink']))
    time.sleep(2)
with open('reddit.csv','w',newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
print(len(rows), 'posts -> reddit.csv')
