# AI Product Brief — Milestone 3

## Product value case

Horizon is a local product and market intelligence demo for product managers, founders, and business analysts who need to understand a product, market, or competitor without manually collecting scattered public sources. The original five-mode flow is restored and extended with an opportunity brief: industry brief, product brief, company brief, feature comparison, competitive differentiation, and opportunity brief. Each mode asks for its own inputs and produces a structured, source-linked briefing.

The final product keeps the Milestone 2 visual interface and adds a credential-free AI path: Horizon retrieves public web snippets, sends them to a local Ollama model for mode-specific structured synthesis, and renders executive summaries, sections, bullets, comparison tables, citations, sources, and limitations. The strongest result evidence must come from a captured live run with the exact request, unedited output, and one preserved failure response.

The most consequential Milestone 2 feedback was to verify source reliability, focus on changing competitor and market information, explain why a product manager would use Horizon instead of an unstructured chat answer, and address repeat use. In response, the original interface was preserved, an opportunity brief was added, source ranking now favors authoritative publishers, source quality is shown alongside the source library, and malformed comparison tables are repaired or rejected. Horizon is differentiated by repeatable research workflows, evidence-linked sections, tradeoffs, limitations, and next questions rather than a blank chat prompt. It remains uncertain whether public search quality and a small local model are strong enough for dependable professional use.

## Engineering credibility checks

The product validates research requests, builds mode-specific search queries, retrieves public web results, asks Ollama for a validated JSON structure using the exact section plan for the selected mode, validates source IDs and table shapes, and renders the data through reusable section, bullet, citation, and table components. If search or Ollama fails, the UI shows an explicit error rather than inventing a result. The source retains the original request-validation and analysis tests, while the new local retrieval/synthesis path still needs a full run on the student's computer.

The main risks are search blocking, weak or stale snippets, incomplete coverage, local-model hallucination, and users treating a polished briefing as authoritative. AI is necessary for grouping and synthesizing heterogeneous public signals into a concise briefing, but it is not the authority for factual claims. The credible next step is a repeat-use stakeholder comparison across changing questions, with raw outputs retained and important claims manually checked.
