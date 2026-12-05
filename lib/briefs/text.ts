import type { Brief, Point } from "@/lib/research/schemas";
import { RESEARCH_CONFIG } from "@/lib/research/types";

export type CitationRef = { where: string; text: string };

/** Every claim in the brief that cites each source, for the Evidence Lens. */
export function citationIndex(brief: Brief): Map<string, CitationRef[]> {
  const index = new Map<string, CitationRef[]>();
  const add = (ids: string[], where: string, text: string) => {
    for (const id of ids) index.set(id, [...(index.get(id) ?? []), { where, text }]);
  };
  brief.keyFindings.forEach((p) => add(p.sourceIds, "Key findings", p.text));
  brief.figures.forEach((f) => add(f.sourceIds, "Market figures", `${f.label}: ${f.value} ${f.unit}`));
  brief.comparison.rows.forEach((row) =>
    row.cells.forEach((cell, i) => add(cell.sourceIds, "Comparison", `${brief.comparison.columns[i]}, ${row.criterion}: ${cell.value}`)),
  );
  brief.sections.forEach((s) => s.points.forEach((p) => add(p.sourceIds, s.heading, p.text)));
  brief.opportunities.forEach((o) => add(o.sourceIds, "Opportunities", `${o.title}: ${o.evidence}`));
  brief.takeaways.forEach((t) => add(t.sourceIds, RESEARCH_CONFIG[brief.type].takeawaysHeading, t.action));
  return index;
}

const cite = (ids: string[]) => (ids.length ? ` [${ids.map((id) => id.slice(1)).join(", ")}]` : "");
const point = (p: Point) => `${p.kind === "fact" ? "" : `(${p.kind === "analysis" ? "Analysis" : "Hypothesis"}) `}${p.text}${cite(p.sourceIds)}`;

export function formatDate(iso: string) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

/** Plain-text version of the brief for the clipboard. */
export function briefToText(brief: Brief): string {
  const config = RESEARCH_CONFIG[brief.type];
  const lines: string[] = [
    brief.title,
    `${config.label}${brief.mode === "sample" ? " (sample)" : ""} · ${formatDate(brief.createdAt)}`,
    "",
    brief.summary,
    "",
    "KEY FINDINGS",
    ...brief.keyFindings.map((p) => `- ${point(p)}`),
  ];
  if (brief.figures.length) {
    lines.push("", "MARKET FIGURES", ...brief.figures.map((f) => `- ${f.label}: ${f.value} ${f.unit} (${f.scope})${cite(f.sourceIds)}`));
  }
  if (brief.comparison.columns.length) {
    lines.push("", "COMPARISON", ["Criterion", ...brief.comparison.columns].join(" | "));
    brief.comparison.rows.forEach((row) =>
      lines.push([row.criterion, ...row.cells.map((c) => `${c.value}${cite(c.sourceIds)}`)].join(" | ")),
    );
  }
  brief.sections.forEach((s) => lines.push("", s.heading.toUpperCase(), ...s.points.map((p) => `- ${point(p)}`)));
  if (brief.opportunities.length) {
    lines.push("", "OPPORTUNITIES");
    brief.opportunities.forEach((o) =>
      lines.push(`- ${o.title}`, `  Who: ${o.who}`, `  Problem: ${o.problem}`, `  Why current solutions fall short: ${o.whyInsufficient}`, `  Evidence: ${o.evidence}${cite(o.sourceIds)}`, `  Unknown: ${o.unknowns}`, `  Next: ${o.nextStep}`),
    );
  }
  lines.push("", config.takeawaysHeading.toUpperCase(), ...brief.takeaways.map((t) => `- ${t.action} (${t.priority} priority). ${t.rationale}${cite(t.sourceIds)}`));
  lines.push("", "LIMITATIONS", ...brief.limitations.map((l) => `- ${l}`));
  lines.push("", "SOURCES", ...brief.sources.map((s) => `[${s.id.slice(1)}] ${s.title}. ${s.publisher}. ${s.url}`));
  return lines.join("\n");
}
