"""Stage 1: collect public Play Store reviews (run on a normal internet connection).
pip install google-play-scraper ; python collect_playstore.py"""
import csv
from google_play_scraper import reviews, Sort
rows, token = [], None
for sort, n in [(Sort.NEWEST, 2000), (Sort.MOST_RELEVANT, 1500)]:
    token = None; got = 0
    while got < n:
        batch, token = reviews('com.urbanclap.urbanclap', lang='en', country='in', sort=sort, count=200, continuation_token=token)
        rows += [dict(star=b['score'], date=b['at'].date().isoformat(), text=b['content'], helpful=b['thumbsUpCount'], src=sort.name) for b in batch]
        got += len(batch)
        if not token or not batch: break
seen, out = set(), []
for r in rows:
    k = (r['text'] or '')[:100] + r['date']
    if k not in seen: seen.add(k); out.append(r)
with open('reviews.csv', 'w', newline='') as f:
    w = csv.DictWriter(f, fieldnames=['id','star','date','text','helpful','src']); w.writeheader()
    for i, r in enumerate(out): w.writerow(dict(id=f'P{i}', **r))
print(len(out), 'reviews -> reviews.csv')   # no reviewer names are kept
