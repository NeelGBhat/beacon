import { describe, expect, it } from "vitest";
import { validateModelOutput, NOT_VERIFIED } from "@/lib/research/validation";
import { parseJson } from "@/lib/research/engine";
import { industryOutput } from "./fixtures";

const IDS = ["S1", "S2"];

describe("validateModelOutput", () => {
  it("accepts a well-formed brief", () => {
    const result = validateModelOutput(industryOutput(), "industry", IDS);
    expect(result.ok).toBe(true);
  });

  it("rejects invalid JSON shapes", () => {
    expect(validateModelOutput(null, "industry", IDS).ok).toBe(false);
    expect(validateModelOutput({ title: "x" }, "industry", IDS).ok).toBe(false);
    expect(parseJson("not json")).toBeNull();
    expect(parseJson('```json\n{"a":1}\n```')).toEqual({ a: 1 });
  });

  it("rejects citations to sources that were not retrieved", () => {
    const output = industryOutput({ keyFindings: [{ text: "Made up.", sourceIds: ["S9"], kind: "fact" }, { text: "Ok.", sourceIds: ["S1"], kind: "fact" }] });
    const result = validateModelOutput(output, "industry", IDS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(" ")).toMatch(/S9/);
  });

  it("rejects facts without sources but allows unsourced analysis", () => {
    const bad = industryOutput({ keyFindings: [{ text: "A fact.", sourceIds: [], kind: "fact" }, { text: "B.", sourceIds: ["S1"], kind: "fact" }] });
    expect(validateModelOutput(bad, "industry", IDS).ok).toBe(false);
    const ok = industryOutput({ keyFindings: [{ text: "A view.", sourceIds: [], kind: "analysis" }, { text: "B.", sourceIds: ["S1"], kind: "fact" }] });
    expect(validateModelOutput(ok, "industry", IDS).ok).toBe(true);
  });

  it("rejects missing required sections", () => {
    const output = industryOutput();
    output.sections = output.sections.filter((s) => s.id !== "risks");
    const result = validateModelOutput(output, "industry", IDS);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.join(" ")).toMatch(/risks/);
  });

  it("uses canonical headings and order", () => {
    const output = industryOutput();
    output.sections.reverse();
    const result = validateModelOutput(output, "industry", IDS);
    expect(result.ok && result.output.sections[0]).toMatchObject({ id: "market-size", heading: "Market size and growth" });
  });

  it("requires sourced figures with units", () => {
    const output = industryOutput({ figures: [{ label: "Size", value: "5", unit: "", scope: "Global", sourceIds: [] }] });
    expect(validateModelOutput(output, "industry", IDS).ok).toBe(false);
  });

  it("checks comparison matrix consistency and marks unsourced cells as not verified", () => {
    const sections = ["overview", "products", "differences", "experience", "tradeoffs", "gaps"].map((id) => ({
      id, heading: id, format: "prose" as const, points: [{ text: "x", sourceIds: ["S1"], kind: "fact" as const }],
    }));
    const base = industryOutput({ sections, figures: [] });
    const comparison = {
      columns: ["A", "B"],
      rows: [
        { criterion: "Price", cells: [{ value: "$10", sourceIds: ["S1"] }, { value: "$12", sourceIds: [] }] },
        { criterion: "Size", cells: [{ value: "Big", sourceIds: ["S2"] }, { value: "Small", sourceIds: ["S2"] }] },
        { criterion: "Weight", cells: [{ value: "1kg", sourceIds: ["S1"] }, { value: "Not verified", sourceIds: [] }] },
      ],
    };
    const ok = validateModelOutput({ ...base, comparison }, "feature", IDS);
    expect(ok.ok && ok.output.comparison.rows[0].cells[1].value).toBe(NOT_VERIFIED);

    const broken = { ...comparison, rows: [...comparison.rows, { criterion: "Ragged", cells: [{ value: "x", sourceIds: ["S1"] }] }] };
    expect(validateModelOutput({ ...base, comparison: broken }, "feature", IDS).ok).toBe(false);
    expect(validateModelOutput({ ...base, comparison: { columns: [], rows: [] } }, "feature", IDS).ok).toBe(false);
  });

  it("removes em dashes from generated prose", () => {
    const output = industryOutput({ summary: "Growth is steady — but uneven." });
    const result = validateModelOutput(output, "industry", IDS);
    expect(result.ok && result.output.summary).toBe("Growth is steady, but uneven.");
  });

  it("requires opportunities for opportunity briefs", () => {
    const sections = ["problem", "segments", "unmet-needs", "signals", "solutions", "risks"].map((id) => ({
      id, heading: id, format: "prose" as const, points: [{ text: "x", sourceIds: ["S1"], kind: "fact" as const }],
    }));
    const result = validateModelOutput(industryOutput({ sections, figures: [] }), "opportunity", IDS);
    expect(result.ok).toBe(false);
  });
});
