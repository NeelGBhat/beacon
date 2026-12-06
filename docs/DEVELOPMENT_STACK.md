# Development stack

## Runtime dependencies
| Package | Why |
| --- | --- |
| next 15.5, react 19 | Existing framework, kept |
| zod 4 | Input schemas, output schema, stored-data validation, JSON schema for structured outputs (`z.toJSONSchema`) |
| server-only | Guarantees the OpenRouter client never enters a client bundle |

Removed: `@google/genai` (unused after the Gemini pipeline was replaced by OpenRouter).

## Dev dependencies
Vitest 5 (unit and integration), Playwright 1.65 (`@playwright/test`, e2e), ESLint 9 with `next/core-web-vitals`, Tailwind v4 (preflight only; styling is hand-written CSS with tokens).

Not added on purpose: Radix, Motion, Lucide, axe-core. Native `<dialog>`, `<details>`, CSS transitions and text glyphs covered the needs without extra client JavaScript.

## Agent skills
All requested skill sets were already installed in this Claude Code environment, so nothing was reinstalled:
- **Superpowers** (obra/superpowers): verification-before-completion and systematic debugging were followed; the directive served as the approved spec, so brainstorming checkpoints were skipped to protect the time budget.
- **Impeccable**: its design hook scanned every written component; critique and polish passes were applied to the rendered screens.
- **Emil Kowalski skills** (incl. apple-design): motion durations, press scale, reduced motion, hover-only effects on hover-capable devices.
- **Vercel plugin skills**: deployment and environment variable workflow.
- **web-design-guidelines / writing guidance**: interface copy and accessibility checks.

## Background agents
Two research agents wrote the six sample briefs in parallel (four converted from the original author's sourced briefs, two researched fresh). Each fetched every cited page and copied excerpts verbatim. Their output was validated by the same code path as live research (`tests/unit/samples.test.ts`).
