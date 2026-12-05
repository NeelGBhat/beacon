# Horizon Product Specification

## Product summary

Horizon is an AI-powered intelligence dashboard for a university class project. It helps a user understand what public sources are saying about any product and its competitors by collecting relevant evidence, grouping similar observations, and producing a concise, source-backed briefing.

Horizon is an evidence organization and synthesis tool, not a recommendation engine. The user forms their own conclusions.

## Core user flow

1. **Define a scope.** The user enters a product name and may add zero or more competitor names. They may optionally choose a time range or source filter if those controls are available.
2. **Retrieve public evidence.** Horizon searches enabled public connectors, beginning with Tavily-backed web search. Results include articles, reviews, discussions, and competitor updates when relevant.
3. **Review retrieval status.** The interface shows which connectors were available, when retrieval occurred, result counts, and limitations. Reddit is shown as unavailable or pending authorization until it is actually approved and configured.
4. **Filter and organize.** Horizon removes obvious duplicates and irrelevant results, labels evidence as snippet-only or full content, and groups similar observations such as complaints, feature requests, reported strengths, comparisons, and workarounds.
5. **Read the briefing.** The user sees a short neutral overview, recurring themes/findings, evidence excerpts, source metadata, and direct links to original sources.
6. **Inspect evidence.** Each finding links to the supporting source(s). The user can distinguish what was retrieved from a provider snippet from content Horizon was able to access in fuller form.

## MVP features

### Scope and retrieval

- Arbitrary product name input; no catalog or product-specific code paths.
- Optional competitor list.
- Server-side Tavily search integration behind an environment variable.
- Provider-neutral connector interface so Reddit can be added later without changing the dashboard contract.
- Clear states for missing credentials, connector failure, no results, partial retrieval, and rate limiting.
- Normalized source records with URL, title, publisher/domain, publication date when available, retrieval timestamp, provider, and content kind.
- URL-preserving deduplication and basic relevance filtering.

### AI analysis

- Gemini-backed classification of retained documents into neutral product-intelligence categories.
- Grouping of semantically similar observations into a small number of recurring themes.
- Concise synthesis constrained to retrieved evidence.
- Structured model output validated on the server.
- Evidence IDs required for every finding and claim shown to the user.
- Explicit “insufficient evidence,” limitations, and uncertainty when appropriate.

### Dashboard

- Premium editorial layout centered on readable briefing content and source provenance.
- Search form with product and competitor inputs.
- Retrieval/status summary.
- Briefing overview and theme sections.
- Evidence excerpts and original-source links.
- Labels for snippet-only versus fuller retrieved content.
- Responsive empty, loading, error, and partial-result states.

### Persistence and boundaries

- Local storage initially, accessed through an adapter.
- No authentication, payments, scheduled jobs, multi-user accounts, or background processing.
- Secrets available only to server-side code and excluded from Git.

## Neutrality and evidence rules

- Never invent a source, URL, quote, customer identity, statistic, or product finding.
- Do not present an AI-generated paraphrase as a direct quote.
- Do not claim that a source was fully read when only a search snippet was available.
- Preserve the source URL and identify the provider.
- Do not infer broad market sentiment from a small retrieved sample without labeling it as a sample.
- Do not provide strategic recommendations, rankings, purchase advice, or prescriptive next steps.

## Non-goals

- Strategic recommendations, product strategy, purchase recommendations, or automated decisions.
- A hardcoded product database or industry-specific taxonomy that prevents arbitrary product searches.
- Guaranteed comprehensive coverage of the web or all customer opinion.
- Reddit access before official approval and working credentials.
- Posting, commenting, voting, messaging, scraping private content, or profiling individual Reddit users.
- Training models on retrieved content.
- Authentication, billing, teams, multi-user permissions, scheduled monitoring, alerts, or production-scale infrastructure.
- Full-text crawling of every result or bypassing robots.txt, paywalls, access controls, or provider terms.
- Advanced personalization, custom dashboards, exports, or integrations before the end-to-end MVP works.

## MVP success criteria

Given valid Tavily and Gemini credentials, a user can enter an arbitrary product, receive a retrieval status, and view a concise briefing whose findings each link to retained source evidence. With missing Reddit authorization, the same flow still works and clearly reports Reddit as unavailable rather than implying it was searched. With no credentials or no results, the application fails gracefully and explains the limitation.
