import { describe, expect, it } from "vitest";
import { SAMPLE_BRIEFS } from "@/lib/samples";
import { briefSchema } from "@/lib/research/schemas";
import { RESEARCH_TYPES } from "@/lib/research/types";
import { validateModelOutput } from "@/lib/research/validation";

describe("sample briefs", () => {
  it("includes one sample per research type", () => {
    expect(Object.keys(SAMPLE_BRIEFS).sort()).toEqual([...RESEARCH_TYPES].sort());
  });

  for (const type of RESEARCH_TYPES) {
    describe(type, () => {
      const brief = SAMPLE_BRIEFS[type];

      it("matches the stored brief schema and is labelled as a sample", () => {
        const result = briefSchema.safeParse(brief);
        expect(result.success ? [] : result.error.issues).toEqual([]);
        expect(brief.mode).toBe("sample");
        expect(brief.type).toBe(type);
      });

      it("passes the same validation as live research", () => {
        const result = validateModelOutput(brief, type, brief.sources.map((s) => s.id));
        expect(result.ok ? [] : result.errors).toEqual([]);
      });

      it("uses unique source IDs and URLs", () => {
        const ids = brief.sources.map((s) => s.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(new Set(brief.sources.map((s) => s.url)).size).toBe(ids.length);
      });

      it("contains no em dashes in authored prose", () => {
        const { sources, ...authored } = brief;
        void sources;
        expect(JSON.stringify(authored)).not.toContain("—");
      });
    });
  }
});
