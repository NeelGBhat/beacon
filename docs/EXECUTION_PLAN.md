# Execution plan

Priorities follow the directive: six working workflows, grounded research, valid citations, deployment, polish, samples, library, feedback, scheduling.

1. **Domain contract** (`lib/research/types.ts`, `schemas.ts`, `validation.ts`): six type configs, Zod input schemas, one output envelope, citation and section validation.
2. **Engine** (`openrouter.ts`, `sources.ts`, `prompts.ts`, `engine.ts`): two parallel web-plugin searches (Exa) produce `url_citation` sources S1..Sn; one JSON-schema synthesis; validation; one repair on the fallback model; typed errors.
3. **API** (`app/api/research/route.ts`): body limit, Zod validation, optional access code, per-instance rate limit, NDJSON stream of real stages.
4. **Samples**: six curated briefs (4 converted from the original author's work, 2 new), each source fetched and excerpted by hand. Delegated to two background agents.
5. **UI**: selection screen, scope forms with examples and progressive disclosure, truthful progress, brief document with Evidence Lens, matrix, takeaways, print stylesheet.
6. **Persistence**: versioned localStorage for library, feedback, preferences, schedules.
7. **Tests**: Vitest unit and integration with fixtures; Playwright e2e with a mocked API route.
8. **Verify, deploy, document, package.**

Live testing needs an `OPENROUTER_API_KEY`; none was available on this machine at the start.
