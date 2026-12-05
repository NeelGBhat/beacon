import { describe, expect, it } from "vitest";
import {
  buildResearchQueryPlan,
  normalizeTavilyResults,
  selectRelevantTavilyResults,
} from "./tavily";
import type { ResearchRequest } from "./research-request";

describe("normalizeTavilyResults", () => {
  it("deduplicates equivalent URLs while preserving the first source URL", () => {
    const sources = normalizeTavilyResults([
      {
        title: "Dyson Airwrap review",
        url: "https://example.com/review?utm_source=tavily#comments",
        content: "A search snippet.",
      },
      {
        title: "Duplicate review",
        url: "https://example.com/review",
        content: "A duplicate result.",
      },
      {
        title: "Customer discussion",
        url: "https://example.org/discussion",
        content: "A discussion excerpt.",
        raw_content: "The fuller retrieved discussion.",
      },
    ]);

    expect(sources).toHaveLength(2);
    expect(sources[0]).toMatchObject({
      url: "https://example.com/review?utm_source=tavily#comments",
      contentKind: "snippet",
      publisher: "example.com",
    });
    expect(sources[1]).toMatchObject({
      contentKind: "retrieved",
      excerpt: "A discussion excerpt.",
    });
  });

  it("ignores malformed provider results", () => {
    expect(
      normalizeTavilyResults([
        null,
        { title: "Missing URL" },
        { url: "https://example.com/missing-title" },
      ]),
    ).toEqual([]);
  });
});

describe("selectRelevantTavilyResults", () => {
  const request: ResearchRequest = {
    mode: "product",
    product: "Nike",
    competitors: [],
  };

  it("ranks substantive discussions above generic storefront listings", () => {
    const result = selectRelevantTavilyResults([
      {
        title: "Google | About this store",
        url: "https://www.google.com/store/nike",
        content: "Nike store profile and shopping information.",
      },
      {
        title: "Nike customer experiences and quality complaints",
        url: "https://example.com/nike-customer-discussion",
        content: "Customers discuss product quality, comfort, sizing, and workarounds in detail.",
        raw_content: "Customers discuss product quality, comfort, sizing, and workarounds in detail.",
      },
    ], request);

    expect(result.sourceEvidence[0].title).toContain("customer experiences");
    expect(result.retrieval.excludedCount).toBe(1);
    expect(result.retrieval.exclusionReasons.genericOrUtility).toBe(1);
  });

  it("cleans navigation and footer noise without removing a customer discussion", () => {
    const sources = normalizeTavilyResults([
      {
        title: "Nike customer discussion",
        url: "https://reddit.com/r/Sneakers/comments/example",
        raw_content: "Open menu Sign up Log in. Customers report Nike shoes wear quickly after regular use. Some commenters mention switching to another model. Reply Share. Privacy Policy Terms of Service All rights reserved.",
      },
    ]);

    expect(sources[0].excerpt).toContain("Customers report Nike shoes wear quickly");
    expect(sources[0].excerpt).toContain("switching to another model");
    expect(sources[0].excerpt).not.toMatch(/Open menu|Privacy Policy|Reply Share|All rights reserved/i);
    expect(sources[0].excerptKind).toBe("cleaned");
  });

  it("removes legal boilerplate and bounds long excerpts at a sentence boundary", () => {
    const sources = normalizeTavilyResults([
      {
        title: "Nike review",
        url: "https://example.com/nike-review",
        raw_content: "The reviewer found the cushioning comfortable for long walks. The fit was narrower than expected, so sizing up was reported as useful. Privacy Policy. Terms of Service. Copyright 2026. All rights reserved.",
      },
    ]);

    expect(sources[0].excerpt).toContain("cushioning comfortable");
    expect(sources[0].excerpt).toContain("sizing up");
    expect(sources[0].excerpt).not.toMatch(/Privacy Policy|Terms of Service|Copyright/i);
    expect(sources[0].excerpt?.length).toBeLessThanOrEqual(360);
  });

  it("preserves a short provider snippet without inventing additional text", () => {
    const sources = normalizeTavilyResults([
      {
        title: "Nike product discussion",
        url: "https://example.com/short-snippet",
        content: "Customers mention the fit is narrow.",
      },
    ]);

    expect(sources[0].excerpt).toBe("Customers mention the fit is narrow.");
    expect(sources[0].excerptKind).toBe("snippet");
  });

  it("plans balanced, category-specific queries for products and industries", () => {
    const productPlan = buildResearchQueryPlan({
      mode: "product",
      product: "Notion",
      competitors: ["Coda"],
    });
    const industryPlan = buildResearchQueryPlan({
      mode: "industry",
      industry: "Semiconductor manufacturing",
      companies: ["TSMC"],
    });

    expect(productPlan).toHaveLength(8);
    expect(productPlan.map((item) => item.category)).toEqual(expect.arrayContaining([
      "customerVoice",
      "productExperience",
      "comparisons",
      "developments",
      "industryContext",
      "publicDiscussion",
      "companyActivity",
    ]));
    expect(productPlan.map((item) => item.query).join(" ")).toMatch(/like|dislike|complaints|praise/i);
    expect(industryPlan).toHaveLength(8);
    expect(industryPlan.map((item) => item.category)).toEqual(expect.arrayContaining([
      "developments",
      "companyActivity",
      "publicDiscussion",
      "marketAnalysis",
      "emergingNeeds",
    ]));
  });

  it("keeps balanced customer voice, separates financial analysis, and preserves diversity", () => {
    const request: ResearchRequest = {
      mode: "product",
      product: "Nike",
      competitors: [],
    };
    const queryPlan = buildResearchQueryPlan(request);
    const result = selectRelevantTavilyResults([
      {
        title: "What customers love about Nike running shoes",
        url: "https://community.example/love",
        content: "Users love the comfort and say the shoes work well for long runs.",
        __queryIndex: 0,
      },
      {
        title: "Nike customer complaint about shoe durability",
        url: "https://reddit.com/r/running/comments/durability",
        content: "A customer reports the sole wore down quickly after regular use.",
        __queryIndex: 1,
      },
      {
        title: "Nike users disagree about sizing and comfort",
        url: "https://review.example/nike-mixed",
        content: "Some users prefer the fit while others find the toe box narrow.",
        __queryIndex: 0,
      },
      {
        title: "Nike announces a new product launch",
        url: "https://news.example/nike-launch",
        content: "Nike announced a new product line and described its intended launch schedule.",
        __queryIndex: 3,
      },
      {
        title: "Nike stock valuation discussion",
        url: "https://finance.example/nike-stock",
        content: "Analysts discuss Nike shares, valuation, earnings, and investor expectations.",
        __queryIndex: 6,
      },
      {
        title: "Google | About this store",
        url: "https://google.example/store/nike",
        content: "Nike store profile shopping hours and products.",
        __queryIndex: 0,
      },
      {
        title: "Unrelated Adidas running discussion",
        url: "https://community.example/adidas",
        content: "Runners discuss Adidas comfort and sizing preferences.",
        __queryIndex: 0,
      },
      {
        title: "Nike launch coverage",
        url: "https://syndicated.example/nike-launch",
        content: "Nike announced a new product line and described its intended launch schedule.",
        __queryIndex: 3,
      },
      {
        title: "Nike product result with no accessible text",
        url: "https://limited.example/nike",
        __queryIndex: 0,
      },
    ], request, queryPlan);

    expect(result.sourceEvidence.map((source) => source.evidenceCategory)).toEqual(expect.arrayContaining([
      "customerVoice",
      "productExperience",
      "developments",
      "marketAnalysis",
    ]));
    expect(result.sourceEvidence.find((source) => source.title.includes("stock"))).toMatchObject({
      evidenceCategory: "marketAnalysis",
    });
    expect(result.sourceEvidence.some((source) => source.title.includes("store"))).toBe(false);
    expect(result.sourceEvidence.some((source) => source.title.includes("Adidas"))).toBe(false);
    expect(result.retrieval.exclusionReasons.genericOrUtility).toBe(1);
    expect(result.retrieval.exclusionReasons.outOfScope).toBe(1);
    expect(result.retrieval.exclusionReasons.insufficientContent).toBe(1);
    expect(result.retrieval.exclusionReasons.repeatedCoverage).toBe(1);
  });

  it("classifies specific products and obscure products without requiring a catalog", () => {
    const dyson = buildResearchQueryPlan({
      mode: "product",
      product: "Dyson Airwrap",
      competitors: ["Shark FlexStyle"],
    });
    const obscure = selectRelevantTavilyResults([
      {
        title: "Kestrel Loom 4 review and workaround",
        url: "https://example.com/kestrel-loom",
        content: "A small number of users describe setup issues and a workaround for the device.",
      },
    ], {
      mode: "product",
      product: "Kestrel Loom 4",
      competitors: [],
    });

    expect(dyson.map((item) => item.category)).toContain("productExperience");
    expect(obscure.sourceEvidence).toHaveLength(1);
    expect(obscure.sourceEvidence[0].evidenceCategory).toBe("productExperience");
  });
});
