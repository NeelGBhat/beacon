# Progress (in order; session ran 15:21 to about 16:00 PST, 2026-12-05)

- Audit complete. Branch `horizon-completion` created from `d8505b6`.
- Domain contract, engine, API route written. Legacy Ollama, Tavily and Gemini pipelines removed.
- UI routes, brief view, Evidence Lens, library, schedules, preferences written.
- 45 unit and integration tests passing. Waiting on curated samples.
- Six samples complete and validated (four converted with corrections, two new).
- Visual QA pass 1 (hierarchy, tokens, mobile nav). 77 unit tests pass.
- Production build pass. e2e 21/21 after fixing port collision and a message bug.
- Deployed to https://horizon-research-kappa.vercel.app; e2e 21/21 against production.
- Visual QA pass 2 (citation order, matrix note). Docs, push and ZIP.
- Key added by the user in Vercel. Live testing found four bugs (reasoning truncation, schema property stripping, matrix label column, figures without years); all fixed with regression tests.
- All six workflows verified live on production; real browser run verified.
- Visual overhaul on `horizon-visual-overhaul`: Wildborn fonts (Cal Sans, Inter) self-hosted, dark stage with paper briefs, Apple-style grouped lists, tab bar on phones, Evidence Lens as a dark sheet with swipe-to-dismiss, horizon-line progress, route and sheet transitions. Independent design review: eight fixes applied (eyebrow removed, header material, no nested card, stage recedes, phone matrix affordance, sample links on phones, readable model names, neutral selection).
- Home refinement: the sample paper card and decorative line were removed; "How a brief is made" is now a drawn five-stage diagram that lights the evidence rail on first view. Market figures show magnitude bars only where comparison is honest. Merged to main and deployed to production; live research verified there.
