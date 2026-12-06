import type { ModelOutput } from "@/lib/research/schemas";

export const ANNOTATIONS = [
  { type: "url_citation", url_citation: { url: "https://example.com/report?utm_source=x", title: "Market report 2026", content: "The market was worth $10 billion in 2025." } },
  { type: "url_citation", url_citation: { url: "https://news.example.org/story", title: "Industry news", content: "Three companies lead the market." } },
  { type: "url_citation", url_citation: { url: "https://example.com/report", title: "Duplicate", content: "dup" } },
  { type: "url_citation", url_citation: { url: "http://127.0.0.1/admin", title: "Private", content: "should be dropped" } },
];

const point = (text: string, sourceIds: string[] = ["S1"]) => ({ text, sourceIds, kind: "fact" as const });

export function industryOutput(overrides: Partial<ModelOutput> = {}): ModelOutput {
  const ids = ["market-size", "players", "customers", "trends", "competition", "risks"];
  return {
    title: "Test market",
    summary: "A short overview.",
    keyFindings: [point("Finding one."), point("Finding two.", ["S2"])],
    sections: ids.map((id) => ({ id, heading: id, format: "prose", points: [point(`About ${id}.`)] })),
    figures: [{ label: "Market size", value: "10", unit: "USD billion (2025)", scope: "Global", sourceIds: ["S1"] }],
    comparison: { columns: [], rows: [] },
    opportunities: [],
    takeaways: [{ action: "Do a thing.", rationale: "Because.", sourceIds: ["S1"], priority: "high" }],
    limitations: ["Limited sources."],
    ...overrides,
  };
}

export function chatResponse(content: string, annotations: unknown[] = [], finishReason = "stop") {
  return new Response(
    JSON.stringify({ model: "test/model", usage: { cost: 0.001 }, choices: [{ finish_reason: finishReason, message: { role: "assistant", content, annotations } }] }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}
