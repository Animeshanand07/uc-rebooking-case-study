# Urban Company rebooking: AI discovery engine (Part 1)

Live dashboard: https://claude.ai/artifact/Kkv1b46j7bqrnbFV1H5LJS (private until you share it)

## Pipeline
1. `pipeline/collect_playstore.py` – public Play Store reviews via google-play-scraper (no names kept).
   `pipeline/collect_reddit.py` – Reddit public search (run locally; blocked from the build environment).
2. Keyword pass on all reviews (category + silent-churn signals). Counts are in `data/silent_churn_signals.csv`.
3. `pipeline/classify.py` + `pipeline/prompt.md` – Claude labels each review: category, sentiment, return intent,
   user type, primary theme, alternative signal. Labels: `labels/*.csv`, merged in `data/labels.csv`.
4. `pipeline/analyze.py` – bias correction (reweight random stratum to Play Store all-time and recent star mix),
   returner vs lapsing comparison, category x theme, opportunity scoring. Output `out/results.json`.
5. `pipeline/export.py` – the CSVs the dashboard reads (`data/`).

## This run (7 Dec 2026)
- 3,018 Play Store reviews (2,040 newest 30 Oct–6 Dec 2026 + most-relevant), 72 Trustpilot reviews, UC Q2 FY27 letter + call.
- Sample: 420 Play Store reviews, per star 50% random / 50% signal-rich (seeded), + 63 unique Trustpilot. 479 usable labels.
- In this run, collection went through a browser on the user's Mac, and labelling was done by Claude (Opus 5.5) in-session
  using exactly prompt.md, because the build environment had no API key and no direct access to Play Store. classify.py
  reproduces it through the API.
- Blocked here: Reddit, YouTube (no API key), MouthShut, consumer forums.

## Validation
`golden_set_20.xlsx`: 20 reviews (4 per star, random stratum). Label blind in "Label here"; "Agreement" computes
per-field agreement with Claude. Log the result in the AI Evidence Log.

## Headline
Reliability is the loudest complaint, but it is ops/supply (out of scope). Among reviews that show customers going
elsewhere, core repairs and appliances leak to the local technician after a post-service doubt (price vs local market,
a fix that came back, warranty friction); InstaHelp leaks to competitor apps. Trust earned in cleaning doesn't carry
over to repairs. Need/Remember drivers are nearly invisible in reviews (silent-churn bias): validate in interviews.

## Web app and deployment
- `index.html`, `engine/`, `afterfix/`: the pages. On GitHub Pages they run without AI (tools only).
- `api/agent.js` (AfterFix agent: the model picks among price_reference, warranty_card, home_care_due), `api/label.js` (review labeller), `api/health.js`.
- `lib/llm.js`: tool-use loop for Anthropic (`ANTHROPIC_API_KEY`, optional `ANTHROPIC_MODEL`) Groq (`GROQ_API_KEY`, optional `GROQ_MODEL`, default auto-picked live model (e.g. openai/gpt-oss-120b)) or Google Gemini (`GEMINI_API_KEY`, optional `GEMINI_MODEL`).
- Vercel: import the repo, framework "Other", add one key as an environment variable, deploy.
- Render: New > Blueprint (uses `render.yaml`) or Web Service with start command `node server.js`; add the key.
- Local: `GEMINI_API_KEY=... node server.js`, then open http://localhost:3000
