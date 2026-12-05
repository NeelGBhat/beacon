# Current state (audit, 2026-12-05)

Baseline commit `d8505b6` on `main`.

## What existed
- Next.js 15 App Router, React 19, TypeScript, Tailwind v4 (mostly hand-written CSS), Vitest. npm.
- One 244-line client component (`app/demo/page.tsx`, 36 KB) held the whole product: six-card selection screen, a generic scope form, and a brief view.
- `/api/research` scraped DuckDuckGo HTML, Bing News RSS and Wikipedia, then called a **local Ollama model** at `127.0.0.1:11434`. This cannot run on Vercel.
- A second, unused pipeline (`lib/tavily.ts`, `lib/analysis/*`, Gemini client, orchestration) plus an unused `/api/local-brief` route.
- Four carefully sourced sample briefs (wearables, Oura Ring, foldables, Notion) were written but **never rendered** (`BriefContent` was dead code; lint warned about it).
- No `.gitignore`, no `.env.example`, no README deployment notes, no e2e tests.

## Baseline checks
| Check | Result |
| --- | --- |
| `tsc --noEmit` | pass |
| `eslint` | 1 warning (unused `BriefContent`) |
| `vitest` | 35 pass, 3 fail (legacy pipeline tests) |

## Use cases
| Use case | Before |
| --- | --- |
| Industry, Product, Company, Feature comparison, Differentiation, Opportunity | Form existed for all six; generation only worked with a local Ollama install; output quality depended on a 3B local model; citations linked straight out with no evidence view |

## Gaps against the brief
1. No hosted model, no OpenRouter, no deployable research path.
2. Retrieval by HTML scraping (fragile, unsourced snippets, no stable source IDs).
3. Validation only checked shape; no citation existence check, no repair step, no type-specific sections.
4. No library, feedback loop, preferences, scheduling, print layout or Evidence Lens.
5. Sample briefs unreachable; no "sample vs live" labelling.
6. Accessibility: buttons for navigation, unlabelled loading state, no focus management, tiny 8 to 9 px mono labels.
7. Secrets hygiene: no `.gitignore`, so `node_modules` and any `.env` could be committed.

## Decision
Keep the stack, brand and selection grid. Replace the monolith and both pipelines with one shared research engine (OpenRouter web plugin + structured outputs + citation validation), proper routes, and browser-local persistence.
