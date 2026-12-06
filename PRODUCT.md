# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Product managers who need to understand a market, product, company, feature set, competitive position or opportunity before making a decision. They use Horizon at a desk, between meetings, and on a phone when reading a finished brief. Secondary audience (confirmed 2026-12-05): the course professor evaluating the prototype through its public Vercel link; the design serves the PM first.

## Product Purpose
Horizon turns a product question into a structured research brief built only from retrieved public sources, with every finding linked to the source that supports it. Success is a PM reaching a decision-ready takeaway in minutes and being able to check any claim in one click.

## Positioning
Evidence first. Horizon rejects citations to sources it did not retrieve, checks numbers in findings against the cited excerpts, marks unsupported comparison cells "Not verified", and shows the excerpt behind every citation in the Evidence Lens. It says what it does not know.

## Operating Context
Six research types: industry, product, company, feature comparison, competitive differentiation, opportunity. Flow: choose a type, define scope, live research (about 10 to 25 seconds, streamed stages), read the brief, open citations, give feedback, save to library, schedule repeats. Briefs are printed or saved as PDF and pasted into documents.

## Capabilities and Constraints
- Library, feedback, preferences and schedules live in the browser only; no accounts.
- Scheduling is a reminder when Horizon is opened, not background automation.
- Six labelled sample briefs work without an API key.
- OpenRouter runs server-side only; no secrets in the client.
- Interface copy and generated prose contain no em dashes.
- Existing routes, accessible names and e2e selectors are part of the contract.

## Brand Commitments
- Name: Horizon.
- Type and material borrowed from the owner's Wildborn brand (confirmed 2026-12-05): Cal Sans display, Inter text, a near-black stage with fine grain, warm paper for documents, red reserved for one meaningful mark.
- Owner's explicit bans: no pill or capsule shapes; no monospace numbering ("01" style).
- Feel: as close to a native Apple product as the web allows; premium, intuitive, no AI-generated look.

## Evidence on Hand
Six sample briefs with hand-checked source excerpts in `lib/samples/`. Live research verified on production (see `docs/TEST_REPORT.md`). No customers, testimonials or usage numbers exist; never invent them.

## Product Principles
1. Every claim is checkable in one click.
2. Say what is unknown rather than filling the gap.
3. The common path is obvious; refinements sit one level deeper.
4. The brief is a document people keep, print and share.

## Accessibility & Inclusion
WCAG AA contrast, complete keyboard use, visible focus, reduced-motion and reduced-transparency respected, readable at 320 px.
