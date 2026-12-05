import {
  parseResearchRequest,
  ResearchRequest,
} from "@/lib/research-request";

export type SourceReference = {
  id: string;
  url: string;
  title: string;
  publisher?: string;
  publishedAt?: string;
  contentKind: "snippet" | "retrieved";
  excerpt?: string;
  excerptKind: "cleaned" | "snippet" | "limited";
  sourceType?: SourceType;
  relevance?: "strong" | "moderate";
  evidenceCategory: EvidenceCategory;
  retrievalQuery: string;
};

export type SourceType = "official" | "news" | "review" | "community" | "analysis" | "other";
export type EvidenceCategory =
  | "customerVoice"
  | "productExperience"
  | "comparisons"
  | "developments"
  | "industryContext"
  | "companyActivity"
  | "publicDiscussion"
  | "marketAnalysis"
  | "emergingNeeds";

export type RetrievalStats = {
  retrievedCount: number;
  excludedCount: number;
  displayedCount: number;
  repeatedCoverageCount: number;
  limitedEvidence: boolean;
  exclusionReasons: {
    duplicateUrl: number;
    repeatedCoverage: number;
    outOfScope: number;
    genericOrUtility: number;
    insufficientContent: number;
    lowRelevance: number;
    malformed: number;
    publisherDominance: number;
  };
  queryCount: number;
  failedQueryCount: number;
  candidateCount: number;
  uniqueSourceCount: number;
  usefulByCategory: Partial<Record<EvidenceCategory, number>>;
  communityCount: number;
  newsAnalysisCount: number;
  limitedContentCount: number;
  duplicatedCoverageCount: number;
};

export type EvidenceReference = {
  sourceId: SourceReference["id"];
  excerpt?: string;
};

export type FindingSentiment = "positive" | "negative" | "mixed" | "neutral" | "notApplicable";

export type BriefingFinding = {
  id: string;
  statement: string;
  evidence: EvidenceReference[];
  sentiment?: FindingSentiment;
};

export type BriefingSection = {
  title: string;
  summary?: string;
  findings: BriefingFinding[];
};

export type SynthesizedBriefing = {
  overview?: BriefingSection;
  customerPerspectives?: BriefingSection;
  workarounds?: BriefingSection;
  competitorActivity?: BriefingSection;
  marketDevelopments?: BriefingSection;
  recurringThemes?: BriefingSection;
};

export type BriefingResult = {
  request: ResearchRequest;
  generatedAt: string;
  analysisStatus?: "complete" | "noObservations" | "noThemes";
  analysisLimitations?: string[];
  briefing?: SynthesizedBriefing;
  overview?: BriefingSection;
  customerFeedback?: BriefingSection;
  workarounds?: BriefingSection;
  competitorActivity?: BriefingSection;
  recurringThemes?: BriefingSection;
  sourceEvidence: SourceReference[];
  retrieval?: RetrievalStats;
};

export type BriefingState =
  | { status: "idle" }
  | { status: "loading"; request: ResearchRequest }
  | { status: "success"; result: BriefingResult }
  | { status: "empty"; request: ResearchRequest }
  | { status: "error"; request: ResearchRequest; message: string };

export function parseBriefingResult(value: unknown): BriefingResult | null {
  if (!value || typeof value !== "object") return null;

  const candidate = value as Record<string, unknown>;
  const request = parseResearchRequest(candidate.request);
  if (
    !request ||
    typeof candidate.generatedAt !== "string" ||
    !Array.isArray(candidate.sourceEvidence)
  ) {
    return null;
  }

  const sourceEvidence = candidate.sourceEvidence.filter(isSourceReference);
  if (sourceEvidence.length !== candidate.sourceEvidence.length) return null;

  const hasBriefing = candidate.briefing !== undefined;
  const briefing = isSynthesizedBriefing(candidate.briefing, sourceEvidence)
    ? candidate.briefing
    : undefined;
  if (hasBriefing && !briefing) return null;

  return {
    request,
    generatedAt: candidate.generatedAt,
    sourceEvidence,
    ...(isAnalysisStatus(candidate.analysisStatus) ? { analysisStatus: candidate.analysisStatus } : {}),
    ...(isStringArray(candidate.analysisLimitations) ? { analysisLimitations: candidate.analysisLimitations } : {}),
    ...(briefing ? { briefing } : {}),
    ...(isRetrievalStats(candidate.retrieval) ? { retrieval: candidate.retrieval } : {}),
  };
}

function isSynthesizedBriefing(
  value: unknown,
  sources: SourceReference[],
): value is SynthesizedBriefing {
  if (!value || typeof value !== "object") return false;

  const sourceIds = new Set(sources.map((source) => source.id));
  const briefing = value as Record<string, unknown>;
  return [
    "overview",
    "customerPerspectives",
    "workarounds",
    "competitorActivity",
    "marketDevelopments",
    "recurringThemes",
  ].every((key) => {
    const section = briefing[key];
    return section === undefined || isBriefingSection(section, sourceIds);
  });
}

function isBriefingSection(value: unknown, sourceIds: Set<string>): value is BriefingSection {
  if (!value || typeof value !== "object") return false;

  const section = value as Record<string, unknown>;
  return (
    typeof section.title === "string" &&
    (section.summary === undefined || typeof section.summary === "string") &&
    Array.isArray(section.findings) &&
    section.findings.every((finding) => isBriefingFinding(finding, sourceIds))
  );
}

function isBriefingFinding(value: unknown, sourceIds: Set<string>): value is BriefingFinding {
  if (!value || typeof value !== "object") return false;

  const finding = value as Record<string, unknown>;
  return (
    typeof finding.id === "string" &&
    typeof finding.statement === "string" &&
    (finding.sentiment === undefined || isFindingSentiment(finding.sentiment)) &&
    Array.isArray(finding.evidence) &&
    finding.evidence.length > 0 &&
    finding.evidence.every((reference) => {
      if (!reference || typeof reference !== "object") return false;
      const evidence = reference as Record<string, unknown>;
      return (
        typeof evidence.sourceId === "string" &&
        sourceIds.has(evidence.sourceId) &&
        (evidence.excerpt === undefined || typeof evidence.excerpt === "string")
      );
    })
  );
}

function isFindingSentiment(value: unknown): value is FindingSentiment {
  return value === "positive" || value === "negative" || value === "mixed" || value === "neutral" || value === "notApplicable";
}

function isSourceReference(value: unknown): value is SourceReference {
  if (!value || typeof value !== "object") return false;

  const source = value as Record<string, unknown>;
  return (
    typeof source.id === "string" &&
    typeof source.url === "string" &&
    typeof source.title === "string" &&
    (source.publisher === undefined || typeof source.publisher === "string") &&
    (source.publishedAt === undefined || typeof source.publishedAt === "string") &&
    (source.excerpt === undefined || typeof source.excerpt === "string") &&
    (source.contentKind === "snippet" || source.contentKind === "retrieved") &&
    (source.excerptKind === "cleaned" || source.excerptKind === "snippet" || source.excerptKind === "limited") &&
    (source.relevance === undefined || source.relevance === "strong" || source.relevance === "moderate") &&
    (source.sourceType === undefined || isSourceType(source.sourceType)) &&
    isEvidenceCategory(source.evidenceCategory) &&
    typeof source.retrievalQuery === "string"
  );
}

function isAnalysisStatus(value: unknown): value is NonNullable<BriefingResult["analysisStatus"]> {
  return value === "complete" || value === "noObservations" || value === "noThemes";
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isSourceType(value: unknown): value is SourceType {
  return value === "official" || value === "news" || value === "review" || value === "community" || value === "analysis" || value === "other";
}

function isEvidenceCategory(value: unknown): value is EvidenceCategory {
  return [
    "customerVoice",
    "productExperience",
    "comparisons",
    "developments",
    "industryContext",
    "companyActivity",
    "publicDiscussion",
    "marketAnalysis",
    "emergingNeeds",
  ].includes(value as EvidenceCategory);
}

function isRetrievalStats(value: unknown): value is RetrievalStats {
  if (!value || typeof value !== "object") return false;
  const stats = value as Record<string, unknown>;
  return (
    typeof stats.retrievedCount === "number" &&
    typeof stats.excludedCount === "number" &&
    typeof stats.displayedCount === "number" &&
    typeof stats.repeatedCoverageCount === "number" &&
    typeof stats.limitedEvidence === "boolean" &&
    isExclusionReasons(stats.exclusionReasons)
  );
}

function isExclusionReasons(value: unknown): boolean {
  if (!value || typeof value !== "object") return false;
  const reasons = value as Record<string, unknown>;
  return [
    "duplicateUrl",
    "repeatedCoverage",
    "outOfScope",
    "genericOrUtility",
    "insufficientContent",
    "lowRelevance",
    "malformed",
    "publisherDominance",
  ].every((key) => typeof reasons[key] === "number");
}
