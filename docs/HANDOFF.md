# Handoff

## Where things are
- Public app: https://horizon-research-kappa.vercel.app (Vercel project `horizon-research`, team `neel-s-projects9`)
- Source: GitHub `niya-bhat/ai-product-milestone-3`, branch `horizon-completion` (pull request into `main`), or `~/Downloads/Horizon-Prototype.zip`.

## Live research
The OpenRouter key is set in the Vercel project as `OPENROUTER_API_KEY2` (Production and Preview; it takes precedence over `OPENROUTER_API_KEY`) and live research is verified for all six workflows (see TEST_REPORT.md). Typical brief: 11 to 25 seconds, about $0.06 to $0.08.

- Keep a credit limit on the OpenRouter key. At about $0.08 per brief, $5 covers roughly 60 briefs.
- Optional: `vercel env add HORIZON_ACCESS_CODE production`, then redeploy, to require a code for live research. Samples stay open.
- Logs: `vercel logs --since 30m --json` shows `[research] ok` lines (model, sources, latency, cost) and `[research] draft invalid` lines with the validation errors when a draft needs repair.
- To try another model, set `OPENROUTER_MODEL` (for example `google/gemini-3.8-flash`, newer and cheaper per token, not benchmarked here) and redeploy.

## Local development
```bash
npm install
cp env.example .env.local   # add the key
npm run dev
npm run check               # typecheck, lint, unit tests
npm run build && npx playwright test
```
Note: `.env.example` could not be created in this environment because of a local permission rule on `.env*` files; the template is `env.example`.

## Known limitations
- A cited source can still fail to support a non-numeric claim. Numbers are checked against excerpts; wording is not.
- Library, feedback, preferences and schedules are per browser; no accounts or sync.
- Scheduling reminds on open; nothing runs in the background.
- Rate limiting is in memory per serverless instance. The OpenRouter credit limit is the hard cap.
- Horizon reads search snippets, not full pages. Citations show support, not proof.
- Sample briefs reflect sources as of 5 December 2026.

## Suggested next steps
1. Durable rate limiting (Upstash or Vercel Firewall rule on `/api/research`) if the link is shared widely.
2. Server-side storage for shareable brief links.
3. Real background scheduling with Vercel Schedules plus storage and notifications.
