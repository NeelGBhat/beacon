# Beacon

**Turn product questions into clear, evidence-backed decisions.**

Beacon is a research workstation for product managers. Pick one of six research types, describe the scope, and Beacon searches public sources, writes a structured brief from that evidence only, and links every finding to the source that supports it.

Academic prototype.

## Screenshots

![Home: pick one of six research types](docs/screenshots/home.png)

| Scope a brief | Read the result |
| :---: | :---: |
| ![Industry brief form](docs/screenshots/research-form.png) | ![Sample industry brief with sources](docs/screenshots/sample-brief.png) |

<p align="center"><img src="docs/screenshots/mobile-home.png" alt="Beacon on mobile" width="260"></p>

## The six research types

| | Type | Input | Central output |
| --- | --- | --- | --- |
| 01 | Industry brief | Market (+ geography, customer, horizon, emphasis) | Sourced market-size figures, players, buyers, trends, risks |
| 02 | Product brief | Company + product | Capabilities, pricing, customer feedback vs company claims |
| 03 | Company brief | Company | Business model, products, position, recent developments |
| 04 | Feature comparison | Feature (+ products, criteria, segment) | Side-by-side comparison matrix with "Not verified" cells |
| 05 | Competitive differentiation | Company or product (+ competitors) | Alternatives matrix, verified differentiators vs hypotheses |
| 06 | Opportunity brief | Market, problem or opportunity area | Opportunity cards (who, problem, evidence, unknowns, next step) and validation experiments |

Each brief also has an executive overview, key findings, decision-ready takeaways, limitations and a numbered source list.

## How research works

```
Scope (Zod)  ->  Retrieval  ->  Synthesis  ->  Validation  ->  Brief
                 2 web searches   1 JSON-schema   citation IDs,    rendered with
                 (OpenRouter      call            sections,        Evidence Lens
                 web plugin, Exa) (primary model) matrix, units
                                                  -> 1 repair on the fallback model if invalid
```

1. **Scope.** Inputs are trimmed, length-limited and validated per type (`lib/research/schemas.ts`).
2. **Retrieval.** Two complementary search queries run through the OpenRouter web plugin. Only URLs returned in `url_citation` annotations become sources. They are deduplicated, stripped of tracking parameters, filtered for private addresses, and numbered S1..Sn (`lib/research/sources.ts`).
3. **Synthesis.** The model receives the sources inside an `<evidence>` block marked as untrusted, plus type-specific instructions and any saved reader preferences, and must return JSON matching a strict schema (`lib/research/prompts.ts`).
4. **Validation.** Every cited ID must exist in the evidence set, facts must cite something, numbers in key findings and figures must appear in the cited excerpts, figures need a year, required sections must be present, comparison rows must match their columns, figures need units and sources. Unsourced matrix cells become "Not verified". One repair call is allowed; if it still fails, nothing is shown (`lib/research/validation.ts`, `lib/research/engine.ts`).
5. **Presentation.** Citations open the **Evidence Lens**: title, publisher, dates, the excerpt (labelled as a search snippet or a hand-checked sample excerpt), every claim in the brief that cites it, and a link to the original.

A citation shows which retrieved source supports a statement. It is not a guarantee the statement is correct, and Beacon does not read full pages during live research.

## Sample vs live research

- **Samples** (`/sample/<type>`, `lib/samples/*.json`) were written ahead of time. Every source was fetched and its excerpt copied verbatim. They are labelled "Sample" everywhere and work with no API key.
- **Live** briefs are generated on request and labelled "Live research".

## Local persistence, feedback and scheduling

All stored in the current browser (`lib/persistence/store.ts`, versioned, malformed data ignored):
- **Library**: live briefs are saved automatically; search, filter, reopen, delete with confirmation.
- **Feedback**: "More like this" / "Less detail" on sections and Helpful / Not helpful with a note on the brief. Feedback maps to five saved research preferences (more comparison, more customer evidence, more practical recommendations, shorter summaries, more risk emphasis) that are sent with the next request. Inspect and reset on `/preferences`. Nothing retrains a model.
- **Scheduled research**: save a scope with a weekly, two-weekly or monthly frequency, see the next due date, edit, remove, or run now. Beacon checks for due schedules when it opens. **It does not run anything while the app is closed.**

## Running locally

Requires Node.js 22+ and npm.

```bash
npm install
cp env.example .env.local   # then add your OpenRouter key
npm run dev                 # http://localhost:3000
```

Without a key, the six sample briefs and every other feature work; live generation returns a clear "not configured" message.

### Environment variables (server only)

| Name | Default | Purpose |
| --- | --- | --- |
| `OPENROUTER_API_KEY` | none | Required for live research. Use a dedicated key with a spending limit. |
| `OPENROUTER_API_KEY2` | none | Optional rotated key. When set, it is used instead of `OPENROUTER_API_KEY`. |
| `OPENROUTER_MODEL` | `google/gemini-3.5-flash` | Retrieval and synthesis model |
| `OPENROUTER_FALLBACK_MODEL` | `anthropic/claude-sonnet-5` | One fallback or repair attempt |
| `OPENROUTER_SEARCH_ENGINE` | `exa` | Web plugin engine |
| `OPENROUTER_SEARCH_RESULTS` | `6` | Results per search query (2 to 10) |
| `BEACON_ACCESS_CODE` | empty | If set, live research asks for this code. Samples never do. |
| `BEACON_RATE_LIMIT_PER_IP` | `6` | Live requests per IP per 10 minutes, per server instance |
| `BEACON_DAILY_LIMIT` | `40` | Live requests per day, per server instance |

## Commands

```bash
npm run dev         # development server
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # vitest unit + integration (mocked OpenRouter)
npm run build && npx playwright test   # e2e against a production build (API mocked in the browser)
npm run check       # typecheck + lint + unit tests
```

## Deploying to Vercel

```bash
vercel link
vercel env add OPENROUTER_API_KEY production  # paste the key at the prompt
vercel --prod
```

Set a spending limit on the OpenRouter key itself. The in-app rate limits are per serverless instance and are not a global guarantee.

## Architecture

```
app/
  page.tsx                  research type selection
  research/[type]/          scope form + live generation
  sample/[type]/            curated sample briefs
  brief/[id]/               saved brief (browser-local)
  library/ scheduled/ preferences/
  api/research/route.ts     validation, limits, NDJSON progress stream
components/shared/          SiteHeader (nav, phone tab bar), Icon (drawn icon set), useStored
components/research/        ScopeForm, GenerationStatus, ResearchWorkspace
components/briefs/          BriefView, EvidenceLens, Feedback
lib/research/               types, schemas, prompts, sources, openrouter, engine, validation, client
lib/persistence/store.ts    library, feedback, preferences, schedules
lib/samples/                six curated sample briefs
tests/unit, tests/e2e
app/fonts/                  Cal Sans and Inter (OFL, self-hosted) with licenses
DESIGN.md, PRODUCT.md       design system and product record
docs/                       audit, plan, design system, editorial guide, demo guide, test report, handoff
```

## Known limitations

- Live research quality depends on what the search engine returns; Beacon sees snippets, not full pages. Numbers are checked against cited excerpts; non-numeric wording is not.
- Rate limiting is in-memory per instance. The OpenRouter spending cap is the real cost control.
- Library, feedback and schedules live in one browser and are not shareable. There are no accounts.
- Scheduling is a reminder system, not background automation.
- Model output can still misread a source. Citations make that checkable; they do not prevent it.

## AI assistance

This iteration was built with Claude Code (Anthropic), including two background research agents that compiled the sample briefs. All sample sources were fetched and checked during that work. See `docs/DEVELOPMENT_STACK.md`.
