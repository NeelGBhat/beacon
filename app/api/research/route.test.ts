import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BriefingResult } from "../../../lib/briefing-result";

const { orchestrateResearch, MockResearchOrchestrationError } = vi.hoisted(() => {
  class MockError extends Error {
    constructor(public readonly message: string, public readonly code: "GEMINI_NOT_CONFIGURED" | "GEMINI_QUOTA" | "GEMINI_UNAVAILABLE" | "ANALYSIS_FAILED" | "ANALYSIS_TIMEOUT") {
      super(message);
    }
  }
  return { orchestrateResearch: vi.fn(), MockResearchOrchestrationError: MockError };
});

vi.mock("../../../lib/research-orchestration", () => ({
  orchestrateResearch,
  ResearchOrchestrationError: MockResearchOrchestrationError,
}));

import { POST } from "./route";

const result = {
  request: { mode: "product", product: "Notion", competitors: [] },
  generatedAt: "2026-10-30T00:00:00.000Z",
  analysisStatus: "complete",
  sourceEvidence: [],
  retrieval: {
    retrievedCount: 0,
    excludedCount: 0,
    displayedCount: 0,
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
    queryCount: 0,
    failedQueryCount: 0,
    candidateCount: 0,
    uniqueSourceCount: 0,
    usefulByCategory: {},
    communityCount: 0,
    newsAnalysisCount: 0,
    limitedContentCount: 0,
    duplicatedCoverageCount: 0,
  },
} satisfies BriefingResult;

beforeEach(() => {
  vi.clearAllMocks();
  process.env.TAVILY_API_KEY = "test-tavily-key";
});

describe("POST /api/research", () => {
  it("validates requests before orchestration", async () => {
    const response = await POST(new Request("http://localhost/api/research", {
      method: "POST",
      body: JSON.stringify({ mode: "product", product: "", competitors: [] }),
    }));

    expect(response.status).toBe(400);
    expect(orchestrateResearch).not.toHaveBeenCalled();
  });

  it("returns the grounded orchestration result", async () => {
    orchestrateResearch.mockResolvedValue(result);
    const response = await POST(new Request("http://localhost/api/research", {
      method: "POST",
      body: JSON.stringify({ mode: "product", product: "Notion", competitors: [] }),
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual(result);
    expect(orchestrateResearch).toHaveBeenCalledWith({
      mode: "product",
      product: "Notion",
      competitors: [],
    });
  });

  it("returns useful configuration and timeout errors without exposing secrets", async () => {
    orchestrateResearch.mockRejectedValueOnce(new MockResearchOrchestrationError(
      "Gemini analysis is not configured on the server.",
      "GEMINI_NOT_CONFIGURED",
    ));
    const configurationResponse = await POST(new Request("http://localhost/api/research", {
      method: "POST",
      body: JSON.stringify({ mode: "industry", industry: "Semiconductors", companies: [] }),
    }));
    expect(configurationResponse.status).toBe(503);
    expect(await configurationResponse.json()).toEqual({
      error: "Gemini analysis is not configured on the server.",
    });

    orchestrateResearch.mockRejectedValueOnce(new MockResearchOrchestrationError(
      "Gemini analysis timed out. Please try again.",
      "ANALYSIS_TIMEOUT",
    ));
    const timeoutResponse = await POST(new Request("http://localhost/api/research", {
      method: "POST",
      body: JSON.stringify({ mode: "industry", industry: "Semiconductors", companies: [] }),
    }));
    expect(timeoutResponse.status).toBe(504);
    expect(JSON.stringify(await timeoutResponse.json())).not.toContain("test-provider");
  });

  it("returns a clear quota response without exposing provider details", async () => {
    orchestrateResearch.mockRejectedValueOnce(new MockResearchOrchestrationError(
      "Gemini quota or rate limit was reached. Please try again later.",
      "GEMINI_QUOTA",
    ));
    const response = await POST(new Request("http://localhost/api/research", {
      method: "POST",
      body: JSON.stringify({ mode: "product", product: "Notion", competitors: [] }),
    }));
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({
      error: "Gemini quota or rate limit was reached. Please try again later.",
    });
  });
});
