---
name: Horizon
description: Evidence-first product research briefs. A dark instrument that hands you a paper document.
colors:
  stage: "#0a0b0c"
  stage-1: "#121415"
  stage-2: "#1a1c1e"
  stage-3: "#24272a"
  hair: "rgb(255 255 255 / 0.08)"
  hair-strong: "rgb(255 255 255 / 0.15)"
  light: "#eceee9"
  dim: "#a9b0ab"
  faint: "#868d88"
  paper: "#f4f1ea"
  paper-2: "#ebe7dd"
  paper-3: "#fbfaf6"
  paper-line: "rgb(20 26 23 / 0.12)"
  ink: "#141a17"
  ink-2: "#48514c"
  ink-3: "#636b66"
  red: "#e5484d"
  red-ink: "#b3132e"
  red-wash: "rgb(179 19 46 / 0.08)"
  error-on-stage: "#ff9592"
  amber-ink: "#8a5a00"
  analysis-ink: "#2d5d86"
typography:
  display:
    fontFamily: "Cal Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.7rem, 1.55rem + 4.6vw, 5.25rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.012em"
    fontVariation: "opsz auto"
  headline:
    fontFamily: "Cal Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 1.65rem + 2.3vw, 3.5rem)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.01em"
  brief-title:
    fontFamily: "Cal Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2.05rem, 1.5rem + 2.5vw, 3.6rem)"
    fontWeight: 400
    lineHeight: 1.06
    letterSpacing: "-0.008em"
  title:
    fontFamily: "Cal Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 1.3rem + 0.8vw, 1.95rem)"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.016em"
  row-title:
    fontFamily: "Cal Sans, Inter, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.28rem"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "-0.012em"
  lede:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "clamp(1.05rem, 0.98rem + 0.35vw, 1.22rem)"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "-0.014em"
  body:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "-0.011em"
    fontFeature: "\"cv11\", \"ss03\""
  body-paper:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: "-0.013em"
  label:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.45
    letterSpacing: "-0.003em"
  cite:
    fontFamily: "Inter, ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    fontSize: "11.5px"
    fontWeight: 650
    lineHeight: 1.65
    letterSpacing: "0em"
    fontFeature: "\"tnum\""
rounded:
  xs: "6px"
  sm: "9px"
  md: "12px"
  control-lg: "14px"
  lg: "18px"
  sheet-phone: "22px"
  xl: "28px"
spacing:
  gutter: "clamp(18px, 4.5vw, 56px)"
  page-max: "1200px"
  row-inset: "20px"
  stack-xs: "4px"
  stack-sm: "8px"
  stack-md: "14px"
  stack-lg: "20px"
  stack-xl: "36px"
  header: "56px"
  header-phone: "50px"
  tabbar-phone: "58px"
components:
  button-primary:
    backgroundColor: "{colors.light}"
    textColor: "{colors.stage}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "42px"
  button-primary-hover:
    backgroundColor: "#ffffff"
  button-primary-large:
    backgroundColor: "{colors.light}"
    textColor: "{colors.stage}"
    rounded: "{rounded.control-lg}"
    padding: "0 24px"
    height: "52px"
  button-secondary:
    backgroundColor: "{colors.stage-2}"
    textColor: "{colors.light}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "42px"
  button-secondary-hover:
    backgroundColor: "{colors.stage-3}"
  button-quiet:
    backgroundColor: "transparent"
    textColor: "{colors.dim}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "42px"
  button-on-paper:
    backgroundColor: "{colors.paper-3}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0 18px"
    height: "42px"
  button-on-paper-pressed:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
  grouped-list:
    backgroundColor: "{colors.stage-1}"
    rounded: "{rounded.lg}"
  grouped-field:
    backgroundColor: "{colors.stage-1}"
    textColor: "{colors.light}"
    padding: "14px 20px 15px"
  grouped-field-focus:
    backgroundColor: "{colors.stage-2}"
  search-input:
    backgroundColor: "{colors.stage-1}"
    textColor: "{colors.light}"
    rounded: "11px"
    padding: "0 14px 0 38px"
    height: "42px"
  segment-selected:
    backgroundColor: "#33373b"
    textColor: "{colors.light}"
    rounded: "8px"
    padding: "0 14px"
    height: "32px"
  nav-item-active:
    backgroundColor: "{colors.stage-2}"
    textColor: "{colors.light}"
    rounded: "{rounded.sm}"
    padding: "0 12px"
    height: "34px"
  cite:
    backgroundColor: "{colors.red-wash}"
    textColor: "{colors.red-ink}"
    typography: "{typography.cite}"
    rounded: "{rounded.xs}"
    padding: "0 5px"
    height: "19px"
  cite-hover:
    backgroundColor: "{colors.red-ink}"
    textColor: "#ffffff"
  paper-sheet:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "clamp(26px, 4.6vw, 68px) clamp(20px, 5.4vw, 84px) clamp(32px, 5vw, 72px)"
  evidence-lens:
    backgroundColor: "rgb(18 20 21 / 0.9)"
    textColor: "{colors.light}"
    width: "min(540px, 100vw)"
    padding: "0 28px 40px"
---

# Design System: Horizon

## Overview

**Creative North Star: "The Dark Instrument and the Paper Document"**

Horizon is a near-black working stage that hands you a warm paper sheet. Everything you operate (choosing a research type, defining scope, watching the research run, filing briefs, setting schedules) happens on the stage in Apple-native forms: inset grouped lists, a segmented control, an opaque top bar that becomes a bottom tab bar on phones. Every brief arrives as paper rising over that stage, and evidence opens as a dark sheet over the paper. Three materials, stacked in one order: stage, paper, lens.

The stage carries a fine static fractal grain (3.5% alpha) and raises surfaces by tone, not by shadow: stage, then graphite steps, then hairlines at 8% and 15% white. Paper is the only light surface in the system and is reserved for the document a PM keeps, prints and pastes. Red is the evidence mark: citations and the research progress light. Its rarity is how a reader learns that red means "checkable".

Density is Apple Settings density: 20 px row insets, 42 px controls, generous page air around tight lists. Motion is short and physical: routes rise and unblur, the sheet rises on a drawer curve while the stage dims, controls press to 0.97. Reduced motion, reduced transparency and increased contrast all have explicit fallbacks.

**Key Characteristics:**
- Near-black grained stage (stage) with tonal graphite surfaces and white hairlines; no decorative gradients.
- Warm paper sheet with green-black ink for every brief; the paper is also the print output.
- Cal Sans display at weight 400 with optical sizing; Inter text with cv11 and ss03, tabular numerals where numbers align.
- Rounded rectangles on a 6 / 9 / 12 / 18 / 28 px scale; never capsules.
- Red only for evidence marks, plus a lighter red for errors on the stage.
- One signature: the horizon line, a single hairline whose light travels as research progresses.

## Colors

A graphite-and-paper palette with one evidence red; every color is either a stage tone, a paper tone, or a mark.

### Primary
- **Evidence Red** (red): the light on the horizon line, the active research step marker, the evidence rail and final node in the "How a brief is made" diagram. On the stage only.
- **Citation Ink Red** (red-ink) over **Citation Wash** (red-wash): the citation chips on paper, the "Live research" mode dot, and the hover color of a source title. The paper's version of the same mark.

### Secondary
- **Error Salmon** (error-on-stage): error text, error icons and danger actions on the stage. Always paired with an icon or a message; never used as decoration.
- **Hypothesis Amber** (amber-ink) and **Analysis Blue** (analysis-ink): the two claim-kind labels inside paper findings. Text color only, at label size.

### Neutral
- **Stage** (stage): the page, the html background, the browser theme color.
- **Graphite 1 to 3** (stage-1, stage-2, stage-3): grouped lists and inputs (1), selected nav, quiet hovers, secondary buttons and excerpts (2), pressed and hovered rows (3).
- **Hairline** (hair) and **Strong Hairline** (hair-strong): every divider and border on the stage. Strong is for buttons, banners, the unlit horizon line and sheet edges.
- **Light** (light): primary text on the stage and the primary button fill.
- **Dim** (dim) and **Faint** (faint): secondary text and labels; faint is the floor for any readable text on the stage.
- **Paper** (paper), **Paper Shade** (paper-2), **Paper White** (paper-3): the brief sheet, its inset notes, table headers and source numbers (shade), and inputs, tables and buttons on paper (white).
- **Paper Rule** (paper-line): every rule on paper.
- **Ink, Ink 2, Ink 3** (ink, ink-2, ink-3): text on paper, from body to metadata.

### Named Rules
**The Evidence Red Rule.** Red marks something you can check: a citation, or the research light that is gathering sources. It is never a brand fill, a button color, or a heading accent.

**The Two Materials Rule.** Stage surfaces use stage tokens; paper surfaces use paper tokens. Controls placed on paper switch to their paper variant (paper-3 fill, paper-line border, ink text); they never carry stage graphite onto the sheet.

## Typography

**Display Font:** Cal Sans, self-hosted Latin subset with opsz and wght axes (fallback Inter, system sans)
**Body Font:** Inter variable, self-hosted Latin (fallback ui-sans-serif, system-ui, -apple-system, Segoe UI)

**Character:** Cal Sans gives headlines a confident, slightly geometric voice at a single weight (400) with optical sizing doing the work across sizes; Inter carries every working word, set slightly tight with the cv11 and ss03 alternates. No monospace anywhere.

### Hierarchy
- **Display** (400, clamp 2.7rem to 5.25rem, 1.02): the one home question. Once per screen at most.
- **Headline** (400, clamp 2.2rem to 3.5rem, 1.06): page titles for library, schedules, preferences, and section headings on the stage.
- **Brief Title** (400, clamp 2.05rem to 3.6rem, 1.06, max 22ch): the title on the paper sheet.
- **Title** (400, clamp 1.5rem to 1.95rem, 1.12): brief section headings, the live generation status line, the Lens source title.
- **Row Title** (400, 1.28rem, 1.2): the title of a row in a grouped list, opportunity headings, library record titles. Display face at row scale is how a list stays expressive.
- **Lede** (400, clamp 1.05rem to 1.22rem, 1.5, max 58ch, dim): one line under a page title.
- **Body** (400, 16px, 1.55): everything on the stage. On paper, reading text steps up to **Body Paper** (17px, 1.65) and findings to 18px.
- **Label** (500, 13px): field labels, metadata terms, the TOC title. Sentence case, never uppercase, never tracked out.
- **Cite** (650, 11.5px, tabular): citation numbers only.

### Named Rules
**The One Weight Display Rule.** Cal Sans is always weight 400. Hierarchy in display type comes from size and optical sizing, not from bolding.

**The No Small Caps Rule.** Labels are sentence-case Inter at 12.5 to 13px, weight 500. There are no uppercase eyebrows, no tracked-out kickers and no "01" numbering anywhere.

## Layout

Pages sit in a 1200 px container with a fluid gutter (clamp 18 px to 56 px). Working pages narrow further: the research workspace to 760 px, list pages to 880 px, the not-found and narrow pages to 720 px. Page padding is clamp 36 px to 88 px on top and clamp 64 px to 120 px below.

The home is a two-column grid (5fr / 6fr) with the hero on the left and the grouped list of research types on the right, followed by the full-width "How a brief is made" diagram. Below 960 px the hero dissolves into the grid so the type list follows the lede directly, and the diagram turns vertical. The brief is a 210 px sticky table of contents beside the sheet; the TOC disappears below 1100 px. Below 720 px the brief sheet nearly fills the screen (8 px inset), the nav becomes a fixed four-column tab bar (58 px plus safe area), and the Evidence Lens becomes a bottom sheet.

Rhythm: stacks of 4, 8, 14 and 20 px inside components; 36 px between a page header and its content; 48 to 72 px between brief sections; row insets of 20 px with hairline separators that start at the inset, not the edge. Touch targets on phones are at least 44 px.

Breakpoints: 719 px (phone), 959 px (home stacks), 1099 px (brief loses its TOC).

## Elevation & Depth

Depth on the stage is tonal: graphite steps and hairlines, no shadows. Shadows appear only where one material physically sits over another: the paper over the stage, the Lens over the paper, the toast over everything. When the paper rises, the stage behind it dims (32% black); when the Lens opens, the paper scales back to 0.982 and dims to 86% brightness. That stacked-sheet depth is the whole elevation model.

### Shadow Vocabulary
- **Paper on stage** (`box-shadow: 0 40px 90px -30px rgb(0 0 0 / 0.7), 0 1px 0 rgb(255 255 255 / 0.06)`): the brief sheet.
- **Diagram panel** (`box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06), 0 40px 80px -48px rgb(0 0 0 / 0.9)`): the "How a brief is made" panel on home. Grouped lists carry the same top highlight at lower strength.
- **Lens over paper** (`box-shadow: -40px 0 100px -20px rgb(0 0 0 / 0.6)`; phone `0 -30px 80px -20px rgb(0 0 0 / 0.6)`): the Evidence Lens.
- **Toast** (`box-shadow: 0 16px 40px -12px rgb(0 0 0 / 0.6)`): transient confirmations.
- **Selected segment** (`box-shadow: 0 1px 2px rgb(0 0 0 / 0.45), inset 0 0.5px 0 rgb(255 255 255 / 0.1)`): the raised thumb of the segmented control.

### Named Rules
**The Material Shadow Rule.** A shadow means one sheet is lying on another. Grouped lists, buttons, inputs and banners are flat; they separate by tone and hairline.

**The Recede Rule.** Whatever opens on top pushes the layer beneath back (dim, slight scale). Never stack a new layer without receding the old one.

## Shapes

Rounded rectangles throughout, chosen by size: 6 px for citation chips and focus rings, 9 px for small controls (nav items, mini buttons, suggestions, small selects), 12 px for standard buttons and paper insets, 14 px for large buttons, banners, toasts and the Lens excerpt, 18 px for grouped lists and error panels, 22 px for sheets on phones, 28 px for the paper sheet on larger screens. Circles are used only for status dots and step markers (7 px to 16 px). No shape is ever a full capsule: a control's radius stays well under half its height.

## Components

### Buttons
Calm, solid and pressable.
- **Shape:** standard radius (12px), 42 px tall; large is 52 px at 14 px radius; small is 34 px at 9 px.
- **Primary:** light fill with stage text, 15 px Inter at weight 550. The one forward action per view.
- **Secondary:** graphite (stage-2) with a strong hairline border; hovers to stage-3.
- **Quiet:** transparent with dim text; hovers to graphite with light text.
- **On paper:** paper-3 fill, paper-line border, ink text; pressed toggles invert to ink fill with paper text.
- **Hover / Press:** hover only on fine pointers; every control scales on press (0.97 for buttons, 0.92 to 0.96 for small controls) on the out-expo curve. The large primary nudges its arrow 2 px on hover.
- **Danger:** text in error salmon, never a red fill.

### Grouped Lists (signature)
Apple's inset grouped list on the stage.
- **Container:** stage-1 fill, hairline border, 18 px radius, clipped.
- **Rows:** 20 px inset; separators are hairlines inset 20 px from the left edge. Row title in Cal Sans at row scale, one line of dim description, a faint chevron that moves 3 px and lightens on hover.
- **Used for:** research types, scope form fields, schedule panel, library records, preferences, feedback log, empty states.

### Inputs / Fields
- **Grouped field:** a label-over-value row inside a grouped list. Transparent input, 17 px text (the lead field uses Cal Sans at title scale). Focus fills the row with stage-2 and draws an inset 1.5 px light ring.
- **Invalid:** inset 1.5 px red ring plus an error-salmon message with an icon.
- **Search:** 42 px, 11 px radius, stage-1, leading search icon; focus brightens the border and lifts to stage-2.
- **Select:** native select with custom chevron, same metrics as search.
- **Checkbox:** 22 px rounded square (7 px radius), fills light with a stage check when on.
- **On paper (feedback note):** paper-3 textarea, 12 px radius, ink border and a 3 px soft ink ring on focus.

### Segmented Control
Emphasis choice in the scope form. Graphite track (11 px radius, 3 px padding), 32 px segments at 8 px radius, the selected thumb raised in #33373b with its soft shadow. Stacks into a three-column grid on phones.

### Navigation
- **Desktop:** opaque stage header (56 px) with the wordmark (sun-on-horizon mark plus "Horizon" in Cal Sans 19 px) and four text links at 14 px weight 500; the current page sits in a stage-2 rounded rectangle.
- **Phone:** the header centers the wordmark (50 px) and the nav moves into a fixed bottom tab bar: four equal columns, a 22 px drawn icon over a 10.5 px label, faint at rest, light when current, icon presses to 0.9.

### Citation Chip
The evidence mark on paper: a 19 px rounded rectangle (6 px radius) of red-wash with red-ink tabular numerals, inverting to a solid red-ink chip with white text on hover. Clicking opens the Evidence Lens at that source.

### The Horizon Line (signature)
A single 1 px strong hairline. Its lit portion is a gradient from transparent to evidence red to a warm #ff8f73, ending in a small sun (9 px, #ffd9cc with a red halo). It appears only while research runs: its width tracks progress (1100 ms out-expo) and a white scan travels along it. Under reduced motion it holds still at its value.

### Paper Sheet
The brief: paper fill, ink text, 28 px radius (22 px on phones), the paper-on-stage shadow, rising 48 px on the drawer curve in 680 ms while the stage dims. Sections are divided by paper rules; the takeaways are set apart by a 2 px ink rule, not a box. In print the sheet becomes plain white paper and everything else disappears.

### Evidence Lens
A dark translucent sheet (rgb 18 20 21 at 90%, 30 px blur with 150% saturation) sliding in from the right at 540 px, or up from the bottom on phones at up to 90% height with a grabber and swipe-to-dismiss. Holds source title, metadata, the excerpt in a stage-2 block, an "Open original source" primary button, and where else the source is cited.

## Do's and Don'ts

### Do:
- **Do** keep the stage tonal: separate surfaces with stage-1 to stage-3 and 8% or 15% white hairlines, not shadows.
- **Do** put every brief, and only briefs, on paper with ink text.
- **Do** reserve red for citations and the research light; use error salmon with an icon for errors on the stage.
- **Do** use inset grouped lists (18 px radius, 20 px row inset, inset hairline separators) for any list of choices or records.
- **Do** set display type in Cal Sans at weight 400 and labels in sentence-case Inter 13 px weight 500.
- **Do** use tabular numerals wherever numbers sit in columns or progress (cites, figures, step details, source counts).
- **Do** give every opening layer the recede treatment and a reduced-motion fallback that fades in 200 ms.
- **Do** draw icons from the single 24 px, 1.6 stroke, round-cap family in the shared Icon component.

### Don't:
- **Don't** use pill or capsule shapes for any control, chip or tag.
- **Don't** use monospace type or zero-padded "01" style numbering.
- **Don't** add uppercase eyebrows or tracked-out kickers above headings.
- **Don't** fill buttons, headings or backgrounds with red.
- **Don't** put stage graphite controls on the paper sheet, or paper tones on the stage.
- **Don't** add shadows to flat stage components such as lists, buttons, inputs or banners.
- **Don't** use em dashes in interface copy.

## Diagram: How a brief is made

The home page explains the pipeline as one drawn path: five stages (Scope, Search, Write, Check, Brief) on an evidence rail. Each stage carries a small excerpt of the real interface built from the industry sample (its scope fields, its first four publishers with citation marks, the brief sections, the checks, an Evidence Lens header). The first time it scrolls into view the rail lights stage by stage (640 ms in-out per segment, 300 ms stagger) while each excerpt rises and unblurs. Without JavaScript, already on screen, or under reduced motion, it renders complete and still. Below 960 px the rail runs vertically.
