"""Stage 2: classify reviews with Claude. Usage: ANTHROPIC_API_KEY=... python classify.py reviews.csv labels.csv
reviews.csv needs columns id,star,text. Re-runnable: skips ids already labelled."""
import csv, json, os, sys, anthropic
PROMPT = open(os.path.join(os.path.dirname(__file__), 'prompt.md')).read()
client = anthropic.Anthropic()
src, dst = sys.argv[1], sys.argv[2]
done = {r['id'] for r in csv.DictReader(open(dst))} if os.path.exists(dst) else set()
out = open(dst, 'a', newline=''); w = csv.writer(out)
if not done: w.writerow(['id','cat','sent','ret','user','theme','alt'])
for r in csv.DictReader(open(src)):
    if r['id'] in done: continue
    msg = client.messages.create(model='claude-sonnet-5-5', max_tokens=200, system=PROMPT,
        messages=[{'role':'user','content':f"Star rating: {r['star']}\nReview: {r['text']}"}])
    j = json.loads(msg.content[0].text[msg.content[0].text.find('{'):msg.content[0].text.rfind('}')+1])
    w.writerow([r['id'], j['cat'], j['sent'], j['ret'], j['user'], j['theme'], j['alt']]); out.flush()
