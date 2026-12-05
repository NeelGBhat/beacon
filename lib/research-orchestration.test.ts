import { beforeEach, describe, expect, it } from "vitest";
import type { EvidenceExtractionResult } from "./analysis/evidence-extraction";
import type { ThemeSynthesisResult } from "./analysis/theme-synthesis";
import {
  orchestrateResearch,
  ResearchOrchestrationError,
} from "./research-orchestration";
import type { SourceReference } from "./briefing-result";
import type { TavilySearchOutput } from "./tavily";
import type { IndustryResearchRequest, ProductResearchRequest } from "./research-request";

const request: ProductResearchRequest = {
  mode: "product",
  product: "Notion",
  competitors: ["Coda"],
};

const source: SourceReference = {
  id: "source-1",
  url: "https://example.com/notion-review",
  title: "Notion review",
  contentKind: "retrieved",
  excerptKind: "cleaned",
  evidenceCategory: "productExperience",
  retrievalQuery: "Notion review",
};

const retrieval: TavilySearchOutput = {
  sourceEvidence: [source],
  documents: [{ sourceId: source.id, content: "Users praise flexible workspaces.", contentKind: "retrieved" }],
  retrieval: {
    retrievedCount: 1,
    excludedCount: 0,
    displayedCount: 1,
    repeatedCoverageCount: 0,
    limitedEvidence: false,
    exclusionReasons: {
      duplicateUrl: 0,
      repeatedCoverage: 0,
      outOfScope: 0,
      genericOrUtility: 0,
      insufficientContent: 0,
      lowRelevance: 0,
      malformed: 0,
      publisherDominance: 0,
    },
    queryCount: 1,
    failedQueryCount: 0,
    candidateCount: 1,
    uniqueSourceCount: 1,
    usefulByCategory: {},
    communityCount: 0,
    newsAnalysisCount: 0,
    limitedContentCount: 0,
    duplicatedCoverageCount: 0,
  },
};

const extraction: EvidenceExtractionResult = {
  observations: [{
    id: "observation-1",
    sourceId: source.id,
    evidenceType: "review",
    observationType: "praise",
    sentiment: "positive",
    observation: "The review praises flexible workspaces.",
    supportingExcerpt: "Users praise flexible workspaces.",
  }],
  classifications: [],
  batchesProcessed: 1,
  rejectedObservationCount: 0,
  cached: false,
};

const synthesis: ThemeSynthesisResult = {
  overview: {
    summary: "The evidence points to flexible workspace organization.",
    themeIds: ["theme-1"],
    evidenceLimitations: ["The sample is limited."],
  },
  themes: [{
    id: "theme-1",
    title: "Flexible organization",
    summary: "A review praises flexible workspace organization.",
    observationIds: ["observation-1"],
    sourceIds: [source.id],
    perspectives: { positive: ["observation-1"] },
    supportPattern: "singleSource",
    evidenceStrength: "limited",
    evidenceLimitations: ["One source only."],
  }],
  observationsConsidered: 1,
  rejectedThemeCount: 0,
  cached: false,
};

beforeEach(() => {
  process.env.TAVILY_API_KEY = "test-tavily-key";
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GEMINI_MODEL = "test-model";
});

describe("research orchestration", () => {
  it("connects retrieval, extraction, synthesis, and the typed briefing result", async () => {
    const result = await orchestrateResearch(request, {
      retrieve: async () => retrieval,
      extract: async () => extraction,
      synthesize: async () => synthesis,
    });

    expect(result.analysisStatus).toBe("complete");
    expect(result.briefing?.overview?.summary).toContain("flexible workspace");
    expect(result.briefing?.recurringThemes?.findings[0].evidence).toEqual([{
      sourceId: source.id,
      excerpt: extraction.observations[0].supportingExcerpt,
    }]);
    expect(result.briefing?.customerPerspectives?.findings[0].sentiment).toBe("positive");
    expect(result.sourceEvidence[0].url).toBe(source.url);
  });

  it("supports industry requests without changing the orchestration contract", async () => {
    const industryRequest: IndustryResearchRequest = {
      mode: "industry",
      industry: "Semiconductor manufacturing",
      companies: ["TSMC"],
    };
    const result = await orchestrateResearch(industryRequest, {
      retrieve: async (received) => {
        expect(received).toEqual(industryRequest);
        return retrieval;
      },
      extract: async () => extraction,
      synthesize: async () => synthesis,
    });

    expect(result.request).toEqual(industryRequest);
    expect(result.analysisStatus).toBe("complete");
  });

  it("returns a no-observations result without calling analysis when retrieval is empty", async () => {
    let extracted = false;
    const result = await orchestrateResearch(request, {
      retrieve: async () => ({ ...retrieval, sourceEvidence: [], documents: [] }),
      extract: async () => {
        extracted = true;
        return extraction;
      },
    });

    expect(result.analysisStatus).toBe("noObservations");
    expect(result.briefing).toBeUndefined();
    expect(extracted).toBe(false);
  });

  it("returns a no-themes result when extraction has no validated observations", async () => {
    const result = await orchestrateResearch(request, {
      retrieve: async () => retrieval,
      extract: async () => ({ ...extraction, observations: [] }),
      synthesize: async () => synthesis,
    });

    expect(result.analysisStatus).toBe("noObservations");
    expect(result.briefing).toBeUndefined();
  });

  it("returns a distinct no-themes result when synthesis finds no supported grouping", async () => {
    const result = await orchestrateResearch(request, {
      retrieve: async () => retrieval,
      extract: async () => extraction,
      synthesize: async () => ({
        ...synthesis,
        overview: { summary: "No supported grouping.", themeIds: [], evidenceLimitations: [] },
        themes: [],
      }),
    });

    expect(result.analysisStatus).toBe("noThemes");
    expect(result.analysisLimitations?.[0]).toContain("no supported themes");
  });

  it("normalizes analysis failures and missing Gemini configuration", async () => {
    await expect(orchestrateResearch(request, {
      retrieve: async () => retrieval,
      extract: async () => { throw new Error("mock timeout"); },
    })).rejects.toMatchObject<Partial<ResearchOrchestrationError>>({
      code: "ANALYSIS_FAILED",
    });

    delete process.env.GEMINI_API_KEY;
    await expect(orchestrateResearch(request, { retrieve: async () => retrieval }))
      .rejects.toMatchObject<Partial<ResearchOrchestrationError>>({
        code: "GEMINI_NOT_CONFIGURED",
      });
  });
});
