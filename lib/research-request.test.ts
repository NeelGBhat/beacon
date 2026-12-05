import { describe, expect, it } from "vitest";
import { parseResearchRequest } from "./research-request";

describe("parseResearchRequest", () => {
  it("accepts and trims Product / Company requests", () => {
    expect(
      parseResearchRequest({
        mode: "product",
        product: " Nike ",
        industry: " athletic footwear ",
        competitors: [" Adidas ", "Puma"],
      }),
    ).toEqual({
      mode: "product",
      product: "Nike",
      industry: "athletic footwear",
      competitors: ["Adidas", "Puma"],
    });
  });

  it("accepts Industry / Market requests and rejects missing required names", () => {
    expect(
      parseResearchRequest({
        mode: "industry",
        industry: " Electric vehicles ",
        companies: ["Tesla", " BYD "],
      }),
    ).toEqual({
      mode: "industry",
      industry: "Electric vehicles",
      companies: ["Tesla", "BYD"],
    });
    expect(
      parseResearchRequest({ mode: "product", product: "", competitors: [] }),
    ).toBeNull();
  });
});
