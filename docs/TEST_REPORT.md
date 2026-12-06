# Test report (2026-12-05)

All results below were produced by running the commands, not estimated.

| Check | Command | Result |
| --- | --- | --- |
| Type checking | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 errors, 0 warnings |
| Unit + integration | `npm test` | 81 / 81 pass (6 files) |
| Production build | `npm run build` | Pass; research and sample routes prerendered |
| E2E, local production build | `npx playwright test` | 21 / 21 pass (17 desktop 1280 px, 4 mobile Pixel 7) |
| E2E, deployed site | `E2E_BASE_URL=https://horizon-research-kappa.vercel.app npx playwright test` | 21 / 21 pass |
| Deployed smoke | curl of every route, headers, API | All routes 200 (unknown route 404), security headers present, API returns 503 `missing_key` and 400 for unsupported types, no key strings in HTML |

## What the automated tests cover
- **Schemas**: all six input schemas, required fields, trimming, list splitting, length and list-size limits, unsupported types and emphasis values.
- **Validation**: invalid JSON, invented source IDs, unsourced facts, missing sections, canonical section order, figures without units or sources, ragged comparison rows, unsourced cells becoming "Not verified", em dash removal, opportunity count.
- **Engine (OpenRouter mocked)**: successful run, stage order, web plugin and JSON-schema request shape, repair with the fallback model, refusal after a failed repair, fallback on provider error, rate limit (429), timeout, too few sources, missing key, URL safety (private hosts, `javascript:`, tracking params), untrusted-evidence prompt framing.
- **Route**: oversized body (413), unsupported type (400), field errors, missing key (503), access code (401), full NDJSON stream, rate limiter windows and daily cap.
- **Persistence**: library save/replace/delete, malformed and outdated storage, storage unavailable, feedback to preference mapping, preference reset, schedule due dates and run tracking.
- **Samples**: each of the six passes the stored-brief schema and the same validation as live research, unique source IDs and URLs, no em dashes in authored text.
- **E2E (API mocked in the browser)**: home and six categories; generation for all six types; saving to and reopening from the library; comparison matrix; Evidence Lens open, source link attributes, Escape to close; feedback turning on a preference that is then sent with the next request; preference reset; schedule save, persistence across reload, Run now and last-run tracking; print layout hides controls; error state keeps input and offers retry; inline validation with focus; examples; samples without a key; mobile navigation; no horizontal overflow at 375 px.

## Live generation (production, real OpenRouter key)
Run against https://horizon-research-kappa.vercel.app after the key was added. Primary model `google/gemini-3.5-flash`, Exa web search, 12 sources per brief.

Final configuration, one brief per workflow:

| Workflow | Question | Result | Time | Reported cost | Repair |
| --- | --- | --- | --- | --- | --- |
| Industry | Electric vehicles, United States | Pass, 12/12 sources cited, 4 market figures matching their sources with years | 14.2 s | $0.059 | No |
| Product | Oura Ring | Pass | 11.8 s | $0.059 | No |
| Company | Airbnb | Pass | 19.7 s | $0.073 | No |
| Feature comparison | Foldable phone displays | Pass, matrix rendered | 24.5 s | $0.080 | No |
| Differentiation | Linear vs Jira, Asana | Pass, 3x4 matrix | 13.5 s | $0.060 | No |
| Opportunity | Research workflows for small product teams | Pass, 2 opportunities | 22.9 s | $0.076 | No |

A second set (Notion AI, Duolingo, AI meeting notes, Notion vs Coda, sleep tracking for shift workers) also passed. Across 12 successful runs the reported cost averaged $0.077 per brief. No brief contained an invented source ID. Generated prose contained no em dashes (em dashes only appear inside verbatim source excerpts).

Real browser run on production (Feature comparison, "AI meeting notes"): progress stages displayed in order, brief arrived in 11 s labelled "Live research", matrix with "Not verified" cells, Evidence Lens labelled the excerpt as a search snippet, brief saved to the library, no console errors.

### Bugs found only by live testing, and fixed
1. **Truncated output.** Gemini 3.5 Flash spent 5,760 of 6,000 output tokens on hidden reasoning (`finish_reason: length`). Fix: `reasoning: { effort: "low", exclude: true }`, 12,000 token budget, tighter length limits, and a truncated draft is retried fresh on the fallback model instead of "repaired". Regression test added.
2. **Schema bug.** The JSON-schema cleanup removed the keyword `format` everywhere, including the section property named `format`, so models never saw its allowed values. Fix: keywords are stripped only from schema nodes, never from property names. Regression test checks every property is present and required.
3. **Matrix label column.** Gemini added a "Criterion" column header, leaving rows one cell short, which forced a slower, costlier repair on every differentiation brief. Fix: prompt clarifies columns, and a redundant label column is dropped when every row is short by one. Differentiation went from 30 to 37 s and $0.10 to $0.13 (repaired) to 13.5 s and $0.06 (first pass).
4. **Figures without years.** Market sizes were returned without the year they refer to. Validation now requires a year; all four figures in the next run matched their sources exactly.

### Quality spot checks
Key findings were compared with their cited excerpts. Most matched word for word (Cox Automotive Q4 2025 EV sales "down 46%", Duolingo Q3 DAU growth "29%", Zoom 33 vs Google Meet 8 languages). Two problems were found: a Tesla market-share claim cited a snippet that did not mention Tesla, and a company brief added a cause the source did not state. Mitigations: numbers in key findings and figures must now appear in the cited excerpts (deterministic check), and the prompt forbids causal wording the excerpt does not state. Non-numeric misattribution can still happen; the Evidence Lens is how a reader checks it.

Total OpenRouter spend during live testing was roughly $1.50 (12 successful briefs at $0.926 reported, plus failed attempts before the fixes). Check the OpenRouter dashboard for the exact figure.

## Manual visual QA
Screens reviewed in a real browser at 375, 768, 1280 and 1440 px: home, scope forms, inline validation, missing-key error, all six sample briefs, comparison matrices, Evidence Lens (desktop side sheet and mobile bottom sheet, focus moves in and returns on close), print emulation. Fixes made from this review: Tailwind `overline` utility clash, missing list markers, loud section feedback controls, clipped mobile nav, double divider in the form, unsorted citation numbers, required-field message wording.

## Issues found by tests and fixed
- Optional comma-list fields rejected a missing value (unit tests).
- Missing required fields said "Enter company." instead of "Enter a company." (e2e).
- e2e suite initially ran against an unrelated app on port 3100; the config now uses its own port and never reuses an existing server.

## Visual overhaul (branch `horizon-visual-overhaul`)
The interface was rebuilt on a new design system (see DESIGN.md): a near-black stage with paper briefs, Cal Sans and Inter, no capsule shapes, no monospace. Routes, accessible names and every e2e selector were kept.

- Unit + integration: 81 / 81 pass. Playwright: 21 / 21 pass (desktop and mobile projects).
- No horizontal overflow at 320 px on home, a scope form with refinements open, a sample brief, library, schedules and preferences.
- Screens captured at 1440 x 900 and 390 x 844: home, scope form, refine open, generation in progress, live brief, comparison matrix, takeaways, Evidence Lens (side sheet and bottom sheet), library empty and filled, preferences, inline validation, provider error. No console errors.
- Keyboard: focus rings visible on stage and paper; print emulation shows paper only, no controls.
- `impeccable detect` design detector: no findings. An independent design review returned "fix" with eight material items; all were applied and recaptured (see PROGRESS.md).

## Production verification (December 6, 2026)
Deployed `main` (merge of PR #1 and PR #2) to https://horizon-research-kappa.vercel.app, which opens without a login.

- Every route returns 200: home, a scope form, a sample brief and the library.
- A live API request (product brief, Notion Calendar) streamed four stages and returned a live brief in about 16 seconds. It was written by Gemini 3.5 Flash from 12 retrieved sources, and every key finding cites source IDs.
- A real browser on a phone viewport went from the home page through Competitive differentiation for "Linear": generation progress, a brief labelled "Live research" with 56 citation marks, and the Evidence Lens opening on a citation. No console errors.
- Locally: 85 / 85 unit tests (four new tests cover the figure-bar scaling rules) and 21 / 21 Playwright tests.
