# Test report (2026-12-05)

All results below were produced by running the commands, not estimated.

| Check | Command | Result |
| --- | --- | --- |
| Type checking | `npm run typecheck` | Pass, 0 errors |
| Lint | `npm run lint` | Pass, 0 errors, 0 warnings |
| Unit + integration | `npm test` | 77 / 77 pass (6 files) |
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

## Not tested: live generation
No OpenRouter key was available during this session, so **no live brief was generated against the real API**. Mocked success does not prove the integration works with real responses. The request format follows the current OpenRouter documentation (web plugin with `url_citation` annotations, `response_format: json_schema`), and both configured models were confirmed to exist in OpenRouter's public model list with structured-output support. The first live run should be watched (see HANDOFF.md).

## Manual visual QA
Screens reviewed in a real browser at 375, 768, 1280 and 1440 px: home, scope forms, inline validation, missing-key error, all six sample briefs, comparison matrices, Evidence Lens (desktop side sheet and mobile bottom sheet, focus moves in and returns on close), print emulation. Fixes made from this review: Tailwind `overline` utility clash, missing list markers, loud section feedback controls, clipped mobile nav, double divider in the form, unsorted citation numbers, required-field message wording.

## Issues found by tests and fixed
- Optional comma-list fields rejected a missing value (unit tests).
- Missing required fields said "Enter company." instead of "Enter a company." (e2e).
- e2e suite initially ran against an unrelated app on port 3100; the config now uses its own port and never reuses an existing server.
