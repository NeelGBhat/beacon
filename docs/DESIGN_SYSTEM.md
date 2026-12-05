# Horizon design system

Editorial research document, not a dashboard. Tokens live in `app/globals.css` (`:root`).

## Colour
| Token | Value | Use |
| --- | --- | --- |
| `--paper` | `#F3F3EC` | Page background |
| `--paper-2` | `#E9EBE4` | Table heads, notices, citation chips |
| `--paper-3` | `#FBFBF7` | Takeaways panel |
| `--ink` | `#182421` | Text, primary buttons |
| `--ink-2` | `#3D4945` | Body prose |
| `--muted` | `#5D6762` | Secondary text (5.4:1 on paper) |
| `--faint` | `#8A938E` | Metadata labels, placeholders, "Not verified" cells (large or non-essential text only) |
| `--line` / `--line-strong` | `#D9DDD5` / `#AEB6B1` | Rules, field underlines |
| `--accent` / `--accent-ink` | `#A85F49` / `#8F4C38` | Terracotta. `--accent-ink` (5.9:1) for text, `--accent` for marks and focus |
| `--danger` | `#9B2F24` | Errors, destructive actions |

No gradients, glows, glass or shadows. Separation comes from 1 px rules and whitespace.

## Type
- Display: **Instrument Serif** 400 for page titles, brief titles, section headings, card titles. Tight tracking (-0.02 to -0.05em).
- Body: **DM Sans** 400/500/600, 16 px base, 1.6 to 1.68 line height, prose capped at 68ch.
- Labels: **DM Mono** 10 to 12 px uppercase with 0.08 to 0.1em tracking, used sparingly for overlines, numbers and metadata.
- Loaded with `next/font` (self-hosted, no layout shift).

## Layout
- Gutter `clamp(20px, 5.5vw, 80px)`, max width 1440 px.
- Home: six-cell ruled grid (3 / 2 / 1 columns).
- Brief: 200 px sticky "On this page" column plus a single reading column (max 860 px). The table of contents collapses below 1080 px. No evidence sidebar: the Evidence Lens is a sheet (right side on desktop, bottom on mobile).

## Components
- **Buttons**: primary (ink fill, terracotta hover), secondary (outline), text button (terracotta, underline on hover), mini button (36 px, quiet). Minimum 44 px targets except mini buttons in dense rows.
- **Fields**: underline inputs, label left, Required/Optional flag right, inline error under the field, `aria-invalid` + `aria-describedby`.
- **Chips**: pill buttons for examples and emphasis radio group.
- **Citations**: numbered mono chips with an enlarged hit area; open the Evidence Lens.
- **Kind tags**: "Analysis" (solid outline) and "Hypothesis" (dashed terracotta) before non-fact statements.
- **Tables**: bordered wrapper with localized horizontal scroll, sticky semantics (`th scope`), "Not verified" in italic faint text.
- **Focus**: 2 px terracotta outline, 3 px offset, everywhere.

## Motion
| Interaction | Duration | Easing |
| --- | --- | --- |
| Hover colour | 140 ms | ease |
| Card invert, arrow nudge | 200 ms | `cubic-bezier(0.23, 1, 0.32, 1)` |
| Press | scale 0.97 | same |
| Evidence Lens enter | 200 ms translate 24 px + fade | same |
| Active research step | 1.6 s pulse on a 12 px marker | ease-in-out |

`prefers-reduced-motion: reduce` disables all animation and transition. Hover effects only apply on `(hover: hover)` devices.

## Print
Navigation, feedback, buttons, table of contents and the lens are hidden. Citations print as `[n]`, sources print with full URLs, findings and table rows avoid page breaks.
