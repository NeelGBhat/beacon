import { describe, expect, it } from "vitest";
import { figureScale } from "@/lib/briefs/figureScale";

const fig = (value: string, unit: string, scope: string) => ({ label: "x", value, unit, scope, sourceIds: ["S1"] });

describe("figureScale", () => {
  it("scales a source's own series against its largest value", () => {
    const out = figureScale([fig("117.4", "USD billion (2024)", "A"), fig("232.2", "USD billion (2030)", "A")]);
    expect(out[0]).toBeCloseTo(117.4 / 232.2);
    expect(out[1]).toBe(1);
  });
  it("never puts different scopes on one scale", () => {
    expect(figureScale([fig("117.4", "USD billion (2024)", "A"), fig("18.8", "USD billion (2024)", "B")])).toEqual([null, null]);
  });
  it("draws shares against 100 but not growth rates", () => {
    expect(figureScale([fig("67.0", "% of ring units (Q2 2026)", "C"), fig("9.8", "% CAGR (2025 to 2030)", "C")])).toEqual([0.67, null]);
  });
  it("skips values that are not numbers", () => {
    expect(figureScale([fig("Not stated", "USD billion", "A"), fig("5", "USD billion", "A")])).toEqual([null, 1]);
  });
});
