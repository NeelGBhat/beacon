# Horizon Implementation Plan

## Architecture decision

Start with a modular Next.js monolith using the App Router, TypeScript, Tailwind CSS, server-side route handlers, and local persistence. Use Tavily as the first live retrieval provider and Gemini for structured classification, grouping, and synthesis. Define a small connector interface so Reddit remains an optional implementation rather than a prerequisite.

The first useful vertical slice is:

```text
search form -> server retrieval -> normalized evidence -> validated AI analysis
             -> neutral briefing with source links
```

This is the simplest practical architecture because it keeps deployment and state management small while isolating provider-specific code and preserving a path to later storage or connectors.

## Milestone 0 — Foundation and contracts

**Outcome:** the project can be implemented without ambiguous data boundaries.

- Initialize the Next.js/TypeScript/Tailwind app if not already present.
- Add strict TypeScript, formatting, linting, and a test runner.
- Define domain types for search requests, connector status, source documents, evidence, findings, themes, and briefings.
- Define a connector contract returning normalized documents plus status and limitations.
- Define environment-variable validation for server-only secrets.
- Add fixture data representing full content, snippet-only content, duplicates, unavailable providers, and empty results.

**Exit criteria:** domain contracts compile; fixture-based tests run without network access; secrets are not imported into client modules.

## Milestone 1 — Live retrieval

**Outcome:** arbitrary product searches return normalized, inspectable web evidence.

- Implement provider-neutral query construction from product and competitor inputs.
- Implement the Tavily connector behind `TAVILY_API_KEY`.
- Normalize titles, URLs, domains, dates, snippets, and available content.
- Preserve exact source URLs and mark whether each result is snippet-only or fuller retrieved content.
- Add URL canonicalization only for deduplication; retain the original display URL.
- Add conservative relevance filtering and result limits.
- Expose connector status, errors, partial results, and retrieval timestamps through the server route.
- Add request validation, timeouts, and safe logging that excludes secrets and raw sensitive payloads.

**Exit criteria:** a configured search can return web sources for arbitrary product names; an unconfigured search produces a useful setup/error state; all behavior is covered with mocked connector tests.

## Milestone 2 — AI analysis and provenance

**Outcome:** retrieved evidence becomes a traceable, neutral briefing.

- Define versioned prompts for classification, theme grouping, and synthesis.
- Send only retained evidence with stable evidence IDs to Gemini from server-side code.
- Require structured JSON output with categories, neutral observations, confidence/limitations, and supporting evidence IDs.
- Validate output against a schema and reject or repair only within strict, testable bounds.
- Verify every cited evidence ID exists and belongs to the current search; omit unsupported claims rather than inventing support.
- Keep quotations separate from paraphrases and permit direct quotes only when the exact source excerpt is available.
- Add deterministic fallback messaging for empty, insufficient, or malformed analysis results.

**Exit criteria:** every displayed finding resolves to retained evidence; snippet-only content remains labeled; malformed or uncited model output cannot reach the UI.

## Milestone 3 — Dashboard experience

**Outcome:** a user can complete the end-to-end workflow in a polished editorial interface.

- Build the search form for product and optional competitors.
- Add loading, empty, error, partial, and unavailable-connector states.
- Build the briefing layout around typography, source readability, restrained color, and clear hierarchy.
- Render overview, recurring themes, findings, limitations, and evidence links.
- Make provider status and content-kind labels visible without overwhelming the reading experience.
- Keep controls purposeful; do not turn the page into a chatbot or a grid of generic metric cards.
- Verify responsive behavior and keyboard accessibility.

**Exit criteria:** a fixture-backed end-to-end path works on a narrow and wide viewport and communicates exactly what was and was not searched.

## Milestone 4 — Local persistence and Reddit-ready connector

**Outcome:** recent work can be revisited locally, and Reddit can be enabled safely if approved.

- Add a local storage adapter for search requests, normalized evidence, and generated briefings.
- Keep storage behind interfaces so a later database migration does not change route or UI contracts.
- Add a Reddit connector implementing the existing contract only after authorization, credentials, and terms have been confirmed.
- Make Reddit capability/configuration explicit in connector status and feature flags.
- Add Reddit-specific tests for read-only retrieval, rate-limit handling, attribution, and disabled/pending states.

**Exit criteria:** the app works identically when Reddit is disabled; when enabled, Reddit results carry provider metadata and the same evidence rules as web results.

## Milestone 5 — Hardening and class-project evaluation

**Outcome:** the prototype is reliable and explainable for a classroom demonstration.

- Add unit, connector contract, route, component, and end-to-end tests.
- Run type checking, linting, formatting, tests, and a production build in CI or a documented local command.
- Test provider failures, timeouts, rate limits, empty results, duplicate sources, malformed model output, and missing credentials.
- Review prompt behavior for fabricated citations, unsupported claims, and strategic recommendations.
- Add a short in-product or documentation note describing coverage limits and the educational prototype status.
- Document environment setup without committing real keys.

**Exit criteria:** the MVP success criteria in [PRODUCT_SPEC.md](./PRODUCT_SPEC.md) pass with deterministic fixtures and with live credentials when available.

## Deferred work

Defer scheduled monitoring, alerts, multi-user accounts, authentication, payments, database-backed scale, advanced personalization, exports, recommendation features, broad crawling, and analytics until the core vertical slice is stable and evaluated.
