# Handoff

## Where things are
- Public app: https://horizon-research-kappa.vercel.app (Vercel project `horizon-research`, team `neel-s-projects9`)
- Source: GitHub `niya-bhat/ai-product-milestone-3`, branch `horizon-completion` (pull request into `main`), or `~/Downloads/Horizon-Prototype.zip`.

## To turn on live research (required, about 5 minutes)
1. On openrouter.ai create a **new key just for this demo** and set a credit limit on it (for example $5).
2. Add it to Vercel without pasting it anywhere else:
   ```bash
   vercel env add OPENROUTER_API_KEY production
   vercel --prod
   ```
3. Optional: `vercel env add HORIZON_ACCESS_CODE production` to require a code for live research. Samples stay open.
4. Run one Industry brief ("Electric vehicles", United States) and check: sources appear in the progress list, citations open the Evidence Lens, the brief says "Live research". Watch `vercel logs` for `[research] ok` lines, which record model, source count, repair, latency and cost.

Estimated cost per live brief from published prices (not measured): two Exa searches of 6 results at $4 per 1,000 results, about $0.05, plus roughly $0.03 to $0.05 of model tokens, so about $0.10. A $5 cap covers roughly 50 briefs. The default per-instance daily cap is 40.

If the first live runs fail validation often, try `OPENROUTER_MODEL=anthropic/claude-sonnet-5` (higher quality, higher cost) or the newer `google/gemini-3.8-flash`. Both are configuration changes only.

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
- Live generation has not yet been exercised against the real API (no key during development).
- Library, feedback, preferences and schedules are per browser; no accounts or sync.
- Scheduling reminds on open; nothing runs in the background.
- Rate limiting is in memory per serverless instance. The OpenRouter credit limit is the hard cap.
- Horizon reads search snippets, not full pages. Citations show support, not proof.
- Sample briefs reflect sources as of 5 December 2026.

## Suggested next steps
1. Add the key and run each workflow once; record latency and cost in TEST_REPORT.md.
2. Durable rate limiting (Upstash or Vercel Firewall rule on `/api/research`) if the link is shared widely.
3. Server-side storage for shareable brief links.
4. Real background scheduling with Vercel Schedules plus storage and notifications.
