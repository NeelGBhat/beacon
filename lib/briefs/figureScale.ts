import type { Brief } from "@/lib/research/schemas";

type Figure = Brief["figures"][number];

/** Unit without its year or period note: "USD billion (2024)" becomes "usd billion". */
function baseUnit(unit: string) {
  return unit.replace(/\(.*?\)/g, "").trim().toLowerCase();
}

function numeric(value: string) {
  const n = Number.parseFloat(value.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Bar lengths (0 to 1) for figures that can be compared honestly, or null when they cannot.
 * Percentages are drawn against 100. Other figures are drawn only against figures with the
 * same scope and base unit (one source's own series, such as a value and its forecast).
 * Estimates from different scopes are never put on one scale.
 */
export function figureScale(figures: Figure[]): (number | null)[] {
  return figures.map((figure) => {
    const value = numeric(figure.value);
    if (value === null) return null;
    const unit = baseUnit(figure.unit);
    if (unit.startsWith("%")) return unit.includes("cagr") || unit.includes("growth") ? null : Math.min(value / 100, 1);
    const peers = figures.filter((other) => other.scope === figure.scope && baseUnit(other.unit) === unit);
    if (peers.length < 2) return null;
    const max = Math.max(...peers.map((peer) => numeric(peer.value) ?? 0));
    return max > 0 ? value / max : null;
  });
}
