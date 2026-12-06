# Editorial guide

Horizon's copy should read like a careful analyst and a product designer wrote it. The aim is accuracy and readability, not disguising authorship.

## What informed this guide
- Federal Plain Language Guidelines (plainlanguage.gov) and the GOV.UK style guide: short sentences, active voice, common words, front-loaded meaning.
- Nielsen Norman Group research on how people read online: users scan, so headings and first sentences carry the meaning.
- Kobak et al., "Delving into ChatGPT usage in academic writing through excess vocabulary" (2024) and Liang et al., "Mapping the increasing use of LLMs in scientific papers" (2024): they describe vocabulary that became more frequent after LLM adoption ("delve", "intricate", "showcase", "pivotal"). We treat this as a description of overused words, not a test of authorship.
- Liang et al., "GPT detectors are biased against non-native English writers" (Patterns, 2023): detectors misclassify human writing, so Horizon never optimizes copy for detectors.
- Wikipedia's "Signs of AI writing" editor guide: a practical list of patterns (inflated significance, formulaic triads, promotional tone, vague attributions).

## Rules for interface copy
1. Name the action: "Generate brief", "Try again", "Open original source". Two to three words.
2. Say what happened and what to do next. "Horizon could not find enough public sources for this scope. Try a broader or more common name."
3. No exclamation marks, emoji, slogans, sparkle language or AI branding.
4. Explain storage and scheduling limits plainly where the user meets them.
5. No em dashes. Use a full stop, comma or colon.

## Rules for research prose (enforced in the prompt, checked in validation)
- Every factual statement cites a retrieved source. Interpretation is labelled Analysis; untested ideas are labelled Hypothesis.
- Numbers keep their unit, year, geography and publisher. If estimates differ, say why in one sentence.
- "No reliable estimate was found" beats a guess.
- One review is an anecdote. Say how representative customer evidence is.
- Recommendations are concrete decisions or tests tied to evidence: "Compare onboarding completion rates before investing in another configuration feature."
- Avoid: delve, leverage, unlock, landscape, game-changer, revolutionize, seamless, robust, cutting-edge, "in today's fast-paced world", closing summaries that repeat the brief.
- Em dashes are stripped from model output by `normalizeText` in `lib/research/validation.ts`.

## 50-point checklist
The directive's 50-point checklist (language, sentence construction, organization, research quality, interface copy) was applied in a manual pass over every authored string and the six sample briefs. The highest-impact items for this product: 31 to 40 (research quality), 11 (em dashes), 41 to 50 (interface copy).
