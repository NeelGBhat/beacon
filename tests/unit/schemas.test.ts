import { describe, expect, it } from "vitest";
import { inputSchemas, parseResearchInput, researchRequestSchema } from "@/lib/research/schemas";
import { RESEARCH_CONFIG, RESEARCH_TYPES, isResearchType } from "@/lib/research/types";

describe("input schemas", () => {
  it("has a schema and a config for every research type", () => {
    for (const type of RESEARCH_TYPES) {
      expect(inputSchemas[type]).toBeDefined();
      expect(RESEARCH_CONFIG[type].fields.some((f) => f.required)).toBe(true);
    }
  });

  it.each([
    ["industry", { market: "Electric vehicles" }],
    ["product", { company: "Oura", product: "Oura Ring" }],
    ["company", { company: "Airbnb" }],
    ["feature", { feature: "Foldable displays", products: "Samsung, Google" }],
    ["differentiation", { subject: "Linear", competitors: "Jira, Asana" }],
    ["opportunity", { area: "Research for small teams" }],
  ] as const)("accepts a valid %s request", (type, raw) => {
    const result = parseResearchInput(type, raw);
    expect(result.ok).toBe(true);
  });

  it.each([
    ["industry", "market"],
    ["product", "product"],
    ["company", "company"],
    ["feature", "feature"],
    ["differentiation", "subject"],
    ["opportunity", "area"],
  ] as const)("requires the main %s field", (type, field) => {
    const result = parseResearchInput(type, { company: type === "product" ? "Oura" : "" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors[field]).toMatch(/Enter/);
  });

  it("trims whitespace and splits comma lists", () => {
    const result = parseResearchInput("feature", { feature: "  AI   notes ", products: "Zoom, , Teams ,Meet" });
    expect(result.ok && result.input).toMatchObject({ feature: "AI notes", products: ["Zoom", "Teams", "Meet"] });
  });

  it("rejects oversized inputs and too many list items", () => {
    expect(parseResearchInput("company", { company: "x".repeat(200) }).ok).toBe(false);
    const many = parseResearchInput("differentiation", { subject: "Linear", competitors: "a,b,c,d,e,f" });
    expect(many.ok).toBe(false);
  });

  it("rejects an unknown emphasis value", () => {
    expect(parseResearchInput("industry", { market: "EVs", emphasis: "Vibes" }).ok).toBe(false);
  });

  it("rejects unsupported research types at the request boundary", () => {
    expect(researchRequestSchema.safeParse({ type: "poetry", input: {} }).success).toBe(false);
    expect(isResearchType("industry")).toBe(true);
    expect(isResearchType("poetry")).toBe(false);
  });
});
