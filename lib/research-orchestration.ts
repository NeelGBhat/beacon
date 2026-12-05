import type {
  BriefingFinding,
  BriefingResult,
  EvidenceReference,
} from "./briefing-result";
import {
  extractEvidence,
  type EvidenceExtractionResult,
  type ExtractedObservation,
} from "./analysis/evidence-extraction";
import {
  synthesizeThemes,
  type ThemeSynthesisResult,
} from "./analysis/theme-synthesis";
import { GeminiProviderError } from "./analysis/gemini-client";
import type { ResearchRequest } from "./research-request";
import { searchTavily, type TavilySearchOutput } from "./tavily";

export class ResearchOrchestrationError extends Error {
  constructor(
    message: string,
    public readonly code: "GEMINI_NOT_CONFIGURED" | "GEMINI_QUOTA" | "GEMINI_UNAVAILABLE" | "ANALYSIS_FAILED" | "ANALYSIS_TIMEOUT",
  ) {
    super(message);
    this.name = "ResearchOrchestrationError";
  }
}

type ResearchOrchestrationDependencies = {
  retrieve?: (request: ResearchRequest, apiKey: string) => Promise<TavilySearchOutput>;
  extract?: (
    request: ResearchRequest,
    sources: TavilySearchOutput["sourceEvidence"],
    documents: TavilySearchOutput["documents"],
  ) => Promise<EvidenceExtractionResult>;
  synthesize?: (
    request: ResearchRequest,
    extraction: EvidenceExtractionResult,
  ) => Promise<ThemeSynthesisResult>;
};

export async function orchestrateResearch(
  request: ResearchRequest,
  dependencies: ResearchOrchestrationDependencies = {},
): Promise<BriefingResult> {
  if (!process.env.TAVILY_API_KEY) {
    throw new ResearchOrchestrationError("Tavily is not configured on the server.", "ANALYSIS_FAILED");
  }
  if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
    throw new ResearchOrchestrationError("Gemini analysis is not configured on the server.", "GEMINI_NOT_CONFIGURED");
  }

  const retrieve = dependencies.retrieve ?? searchTavily;
  const extract = dependencies.extract ?? extractEvidence;
  const synthesize = dependencies.synthesize ?? synthesizeThemes;
  const searchResult = await retrieve(request, process.env.TAVILY_API_KEY);
  const base = {
    request,
    generatedAt: new Date().toISOString(),
    sourceEvidence: searchResult.sourceEvidence,
    retrieval: searchResult.retrieval,
  } satisfies BriefingResult;

  if (searchResult.sourceEvidence.length === 0) {
    return {
      ...base,
      analysisStatus: "noObservations",
      analysisLimitations: ["No usable source evidence was retrieved for this request."],
    };
  }

  let extraction: EvidenceExtractionResult;
  try {
    extraction = await extract(request, searchResult.sourceEvidence, searchResult.documents);
  } catch (error) {
    throw toAnalysisError(error);
  }

  if (extraction.observations.length === 0) {
    return {
      ...base,
      analysisStatus: "noObservations",
      analysisLimitations: [
        "Retrieved sources did not produce any validated observations.",
        ...(searchResult.retrieval.limitedEvidence ? ["Some retrieved evidence was limited to provider snippets."] : []),
      ],
    };
  }

  let synthesis: ThemeSynthesisResult;
  try {
    synthesis = await synthesize(request, extraction);
  } catch (error) {
    throw toAnalysisError(error);
  }

  if (synthesis.themes.length === 0) {
    return {
      ...base,
      analysisStatus: "noThemes",
      analysisLimitations: [
        "Validated observations were available, but no supported themes could be formed.",
      ],
    };
  }

  return {
    ...base,
    analysisStatus: "complete",
    analysisLimitations: [
      ...synthesis.overview.evidenceLimitations,
      ...(searchResult.retrieval.limitedEvidence ? ["Some source evidence is limited to provider snippets."] : []),
    ],
    briefing: buildBriefing(synthesis, extraction.observations),
  };
}

function buildBriefing(
  synthesis: ThemeSynthesisResult,
  observations: ExtractedObservation[],
): NonNullable<BriefingResult["briefing"]> {
  const observationsById = new Map(observations.map((observation) => [observation.id, observation]));
  const supportedObservationIds = new Set(synthesis.themes.flatMap((theme) => theme.observationIds));
  const supportedObservations = observations.filter((observation) => supportedObservationIds.has(observation.id));

  const sections = synthesis.themes.map((theme) => {
    const themeObservations = theme.observationIds
      .map((id) => observationsById.get(id))
      .filter((observation): observation is ExtractedObservation => Boolean(observation));
    return {
      theme,
      observations: themeObservations,
    };
  });

  const briefing: NonNullable<BriefingResult["briefing"]> = {
    overview: {
      title: "Overview",
      summary: synthesis.overview.summary,
      findings: synthesis.themes.map((theme) => themeFinding(theme.id, theme.summary, theme.observationIds, observationsById)),
    },
    recurringThemes: {
      title: "Recurring themes",
      summary: "Themes are grouped from validated observations; limited evidence is labeled rather than treated as broad consensus.",
      findings: sections.map(({ theme }) => themeFinding(
        theme.id,
        `${theme.title}: ${theme.summary}${theme.disagreement ? ` ${theme.disagreement}` : ""}`,
        theme.observationIds,
        observationsById,
      )),
    },
  };

  const customerObservations = supportedObservations.filter((observation) => [
    "praise", "complaint", "mixedExperience", "featureRequest", "workaround",
  ].includes(observation.observationType));
  const workaroundObservations = supportedObservations.filter((observation) => observation.observationType === "workaround");
  const comparisonObservations = supportedObservations.filter((observation) => observation.observationType === "comparison");
  const developmentObservations = supportedObservations.filter((observation) => [
    "companyDevelopment", "marketDevelopment",
  ].includes(observation.observationType));

  addObservationSection(briefing, "customerPerspectives", "Customer perspectives", customerObservations);
  addObservationSection(briefing, "workarounds", "Workarounds and requests", workaroundObservations);
  addObservationSection(briefing, "competitorActivity", "Comparisons and competitor activity", comparisonObservations);
  addObservationSection(briefing, "marketDevelopments", "Company and market developments", developmentObservations);

  return briefing;
}

function addObservationSection(
  briefing: NonNullable<BriefingResult["briefing"]>,
  key: "customerPerspectives" | "workarounds" | "competitorActivity" | "marketDevelopments",
  title: string,
  observations: ExtractedObservation[],
): void {
  if (observations.length === 0) return;
  briefing[key] = {
    title,
    findings: observations.map((observation) => ({
      id: observation.id,
      statement: observation.observation,
      sentiment: observation.sentiment,
      evidence: [{
        sourceId: observation.sourceId,
        excerpt: observation.supportingExcerpt,
      }],
    })),
  };
}

function themeFinding(
  id: string,
  statement: string,
  observationIds: string[],
  observationsById: Map<string, ExtractedObservation>,
): BriefingFinding {
  const evidence = observationIds
    .map((observationId) => observationsById.get(observationId))
    .filter((observation): observation is ExtractedObservation => Boolean(observation))
    .map((observation): EvidenceReference => ({
      sourceId: observation.sourceId,
      excerpt: observation.supportingExcerpt,
    }));
  return { id, statement, evidence };
}

function toAnalysisError(error: unknown): ResearchOrchestrationError {
  if (error instanceof ResearchOrchestrationError) return error;
  if (error instanceof GeminiProviderError) {
    if (error.code === "GEMINI_NOT_CONFIGURED") {
      return new ResearchOrchestrationError(error.message, "GEMINI_NOT_CONFIGURED");
    }
    if (error.code === "GEMINI_QUOTA") {
      return new ResearchOrchestrationError(error.message, "GEMINI_QUOTA");
    }
    if (error.code === "GEMINI_UNAVAILABLE") {
      return new ResearchOrchestrationError(error.message, "GEMINI_UNAVAILABLE");
    }
    if (error.code === "GEMINI_TIMEOUT") {
      return new ResearchOrchestrationError(error.message, "ANALYSIS_TIMEOUT");
    }
  }
  if (error instanceof Error && error.name === "AbortError") {
    return new ResearchOrchestrationError("Gemini analysis timed out. Please try again.", "ANALYSIS_TIMEOUT");
  }
  return new ResearchOrchestrationError("Gemini analysis could not be completed.", "ANALYSIS_FAILED");
}
