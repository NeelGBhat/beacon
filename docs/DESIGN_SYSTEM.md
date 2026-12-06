# Design system

The full, token-level design system lives in [`DESIGN.md`](../DESIGN.md) at the repository root, with machine-readable tokens in `.impeccable/design.json`. It is derived from the shipped CSS in `app/globals.css`.

In brief:

- **World.** A near-black stage with fine grain holds the working interface. Every brief arrives as a warm paper sheet rising over it, and the Evidence Lens opens as a dark sheet over the paper.
- **Type.** Cal Sans (display, self-hosted Latin subset with optical-size and weight axes) and Inter (text, tabular numerals). Both are SIL Open Font License faces shared with the Wildborn brand; licenses are in `app/fonts/`. No monospace anywhere.
- **Shape.** Rounded rectangles on a 6 / 9 / 12 / 18 / 28 px scale. No capsule or pill shapes.
- **Colour.** Red is reserved for evidence: citation marks and the research progress light. Errors on the stage borrow a lighter red with an icon.
- **Structure.** Apple-style inset grouped lists, a segmented control for emphasis, a bottom tab bar on phones, sheets for the brief and the Evidence Lens.
- **Signature.** The horizon line: one hairline whose light marks progress through the research stages.
- **Motion.** Route entrance (rise and unblur), paper sheet rise while the stage recedes, sheet transitions for the Lens with swipe-to-dismiss on phones, press feedback on every control. Reduced motion, reduced transparency and increased contrast are honoured.
