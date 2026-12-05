import type {
  EvidenceCategory,
  RetrievalStats,
  SourceReference,
  SourceType,
} from "./briefing-result";
import type { ResearchRequest } from "./research-request";

const TAVILY_SEARCH_URL = "https://api.tavily.com/search";

// Basic Tavily search is one credit per search according to Tavily's current
// pricing guidance. The initial plan costs five credits; expansion can add at
// most three more and never repeats a query.
export const RETRIEVAL_LIMITS = {
  initialQueryCount: 5,
  maximumQueryCount: 8,
  resultsPerQuery: 6,
  usefulSourceTarget: 15,
  maximumDisplayedSources: 30,
  maximumSourcesPerPublisher: 3,
} as const;

type TavilyResult = {
  title?: unknown;
  url?: unknown;
  content?: unknown;
  raw_content?: unknown;
  published_date?: unknown;
};

type TavilyPayload = { results?: unknown };

export type ResearchQuery = {
  query: string;
  category: EvidenceCategory;
};

type Candidate = {
  source: SourceReference;
  rawContent: string;
  score: number;
  coverageKey: string;
};

type CandidateCollection = {
  candidates: Candidate[];
  duplicateUrl: number;
  malformed: number;
};

export type RetrievedSourceDocument = {
  sourceId: SourceReference["id"];
  content: string;
  contentKind: SourceReference["contentKind"];
};

export type TavilySearchOutput = {
  sourceEvidence: SourceReference[];
  retrieval: RetrievalStats;
  documents: RetrievedSourceDocument[];
};

export function buildResearchQuery(request: ResearchRequest): string {
  return buildResearchQueryPlan(request)[0].query;
}

export function buildResearchQueries(request: ResearchRequest): string[] {
  return buildResearchQueryPlan(request).map((item) => item.query);
}

export function buildResearchQueryPlan(request: ResearchRequest): ResearchQuery[] {
  if (request.mode === "product") {
    const subject = quote(request.product);
    const context = request.industry ? ` ${quote(request.industry)}` : "";
    const competitors = request.competitors.length
      ? ` competitors ${request.competitors.map(quote).join(", ")}`
      : "";
    const productSpecific = looksLikeSpecificProduct(request.product);
    const developmentFocus = productSpecific
      ? "recent product launches product updates"
      : "recent company launches company developments";
    const queries: ResearchQuery[] = [
      {
        query: `${subject}${context} customer experiences what users like dislike reviews`,
        category: "customerVoice",
      },
      {
        query: `${subject}${context} complaints praise feature requests workarounds`,
        category: "productExperience",
      },
      {
        query: `${subject}${competitors} product comparisons customer preferences alternatives`,
        category: "comparisons",
      },
      {
        query: `${subject} ${developmentFocus} company announcements`,
        category: "developments",
      },
      {
        query: `${subject}${context} industry context consumer trends specialist analysis`,
        category: "industryContext",
      },
    ];

    queries.push(
      {
        query: `${subject} public forums Reddit customer discussion experiences`,
        category: "publicDiscussion",
      },
      {
        query: `${subject} official newsroom investor product company update`,
        category: "companyActivity",
      },
      {
        query: `${subject}${context} specialist publication independent review analysis`,
        category: "industryContext",
      },
    );
    return queries;
  }

  const subject = quote(request.industry);
  const companies = request.companies.length
    ? ` companies ${request.companies.map(quote).join(", ")}`
    : "";

  return [
    {
      query: `${subject} important industry news developments emerging trends`,
      category: "developments",
    },
    {
      query: `${subject}${companies} company activity competitive developments`,
      category: "companyActivity",
    },
    {
      query: `${subject} public discussions market perspectives emerging needs`,
      category: "publicDiscussion",
    },
    {
      query: `${subject} industry analysis financial analysis market outlook`,
      category: "marketAnalysis",
    },
    {
      query: `${subject} technology trends demand shifts specialist research`,
      category: "emergingNeeds",
    },
    {
      query: `${subject} public forum discussion practitioner perspectives`,
      category: "publicDiscussion",
    },
    {
      query: `${subject}${companies} public filings investor analysis industry report`,
      category: "marketAnalysis",
    },
    {
      query: `${subject} specialist publication research emerging technology needs`,
      category: "emergingNeeds",
    },
  ];
}

export async function searchTavily(
  request: ResearchRequest,
  apiKey: string,
): Promise<TavilySearchOutput> {
  const plan = buildResearchQueryPlan(request);
  const resultSets: unknown[] = [];
  const failedQueries = new Set<string>();
  const executedQueries: ResearchQuery[] = [];

  for (const [queryIndex, query] of plan.slice(0, RETRIEVAL_LIMITS.initialQueryCount).entries()) {
    executedQueries.push(query);
    const result = await runTavilyQuery(query, apiKey);
    if (result.ok) resultSets.push(...tagResults(result.results, queryIndex));
    else failedQueries.add(query.query);
  }

  let selection = selectRelevantTavilyResults(resultSets, request, executedQueries);
  const missingCategories = getMissingCategories(request, selection.sourceEvidence);
  const remainingQueries = plan.filter(
    (query) => !executedQueries.some((executed) => executed.query === query.query),
  );

  for (const query of remainingQueries.slice(0, RETRIEVAL_LIMITS.maximumQueryCount - executedQueries.length)) {
    if (hasAdequateCoverage(selection, missingCategories)) break;
    executedQueries.push(query);
    const result = await runTavilyQuery(query, apiKey);
    if (result.ok) resultSets.push(...tagResults(result.results, executedQueries.length - 1));
    else failedQueries.add(query.query);
    selection = selectRelevantTavilyResults(resultSets, request, executedQueries);
  }

  return {
    ...selection,
    retrieval: {
      ...selection.retrieval,
      queryCount: executedQueries.length,
      failedQueryCount: failedQueries.size,
    },
  };
}

function tagResults(results: unknown[], queryIndex: number): unknown[] {
  return results.map((result) =>
    result && typeof result === "object"
      ? { ...(result as Record<string, unknown>), __queryIndex: queryIndex }
      : result,
  );
}

async function runTavilyQuery(
  researchQuery: ResearchQuery,
  apiKey: string,
): Promise<{ ok: true; results: unknown[] } | { ok: false }> {
  try {
    const response = await fetch(TAVILY_SEARCH_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query: researchQuery.query,
        search_depth: "basic",
        max_results: RETRIEVAL_LIMITS.resultsPerQuery,
        include_answer: false,
        include_raw_content: true,
      }),
      cache: "no-store",
    });
    if (!response.ok) return { ok: false };
    const payload = (await response.json()) as TavilyPayload;
    return { ok: true, results: Array.isArray(payload.results) ? payload.results : [] };
  } catch {
    return { ok: false };
  }
}

export function normalizeTavilyResults(value: unknown): SourceReference[] {
  return collectCandidates(value).candidates.map((candidate, index) => ({
    ...candidate.source,
    id: `source-${index + 1}`,
  }));
}

export function selectRelevantTavilyResults(
  value: unknown,
  request: ResearchRequest,
  queryPlan: ResearchQuery[] = buildResearchQueryPlan(request),
): TavilySearchOutput {
  const collection = collectCandidates(value, request, queryPlan);
  const exclusionReasons = {
    duplicateUrl: collection.duplicateUrl,
    repeatedCoverage: 0,
    outOfScope: 0,
    genericOrUtility: 0,
    insufficientContent: 0,
    lowRelevance: 0,
    malformed: collection.malformed,
    publisherDominance: 0,
  };
  const eligible: Candidate[] = [];

  for (const candidate of collection.candidates) {
    if (!matchesResearchScope(candidate.source, request)) {
      exclusionReasons.outOfScope += 1;
    } else if (isGenericOrUtility(candidate.source)) {
      exclusionReasons.genericOrUtility += 1;
    } else if (candidate.source.excerptKind === "limited") {
      exclusionReasons.insufficientContent += 1;
    } else if (candidate.score < 0) {
      exclusionReasons.lowRelevance += 1;
    } else {
      eligible.push(candidate);
    }
  }

  const selected: Candidate[] = [];
  const seenCoverage = new Set<string>();
  const publisherCounts = new Map<string, number>();
  const categoryCounts = new Map<EvidenceCategory, number>();
  const remaining = [...eligible];
  while (remaining.length > 0 && selected.length < RETRIEVAL_LIMITS.maximumDisplayedSources) {
    remaining.sort((left, right) => {
      const leftPublisher = left.source.publisher ?? "unknown";
      const rightPublisher = right.source.publisher ?? "unknown";
      const leftScore = left.score +
        (publisherCounts.has(leftPublisher) ? 0 : 3) +
        ((categoryCounts.get(left.source.evidenceCategory) ?? 0) === 0 ? 2 : 0);
      const rightScore = right.score +
        (publisherCounts.has(rightPublisher) ? 0 : 3) +
        ((categoryCounts.get(right.source.evidenceCategory) ?? 0) === 0 ? 2 : 0);
      return rightScore - leftScore;
    });
    const candidate = remaining.shift();
    if (!candidate) break;
    if (selected.length >= RETRIEVAL_LIMITS.maximumDisplayedSources) break;
    if (seenCoverage.has(candidate.coverageKey)) {
      exclusionReasons.repeatedCoverage += 1;
      continue;
    }
    const publisher = candidate.source.publisher ?? "unknown";
    if ((publisherCounts.get(publisher) ?? 0) >= RETRIEVAL_LIMITS.maximumSourcesPerPublisher) {
      exclusionReasons.publisherDominance += 1;
      continue;
    }
    seenCoverage.add(candidate.coverageKey);
    publisherCounts.set(publisher, (publisherCounts.get(publisher) ?? 0) + 1);
    categoryCounts.set(
      candidate.source.evidenceCategory,
      (categoryCounts.get(candidate.source.evidenceCategory) ?? 0) + 1,
    );
    selected.push(candidate);
  }

  const sourceEvidence = selected.map((candidate, index) => ({
    ...candidate.source,
    id: `source-${index + 1}`,
    relevance: candidate.score >= 9 ? "strong" as const : "moderate" as const,
  }));
  const retrievedCount = countProviderResults(value);
  const usefulByCategory = countCategories(sourceEvidence);

  return {
    sourceEvidence,
    documents: selected.map((candidate, index) => ({
      sourceId: `source-${index + 1}`,
      content: candidate.rawContent || candidate.source.excerpt || "",
      contentKind: candidate.source.contentKind,
    })),
    retrieval: {
      queryCount: queryPlan.length,
      failedQueryCount: 0,
      retrievedCount,
      candidateCount: retrievedCount,
      uniqueSourceCount: collection.candidates.length,
      excludedCount: Math.max(0, retrievedCount - sourceEvidence.length),
      displayedCount: sourceEvidence.length,
      repeatedCoverageCount: exclusionReasons.repeatedCoverage,
      duplicatedCoverageCount: exclusionReasons.repeatedCoverage,
      limitedEvidence: sourceEvidence.some((source) => source.excerptKind !== "cleaned"),
      limitedContentCount: sourceEvidence.filter((source) => source.excerptKind !== "cleaned").length,
      usefulByCategory,
      communityCount: sourceEvidence.filter((source) => source.sourceType === "community").length,
      newsAnalysisCount: sourceEvidence.filter((source) => source.sourceType === "news" || source.sourceType === "analysis").length,
      exclusionReasons,
    },
  };
}

function collectCandidates(
  value: unknown,
  request?: ResearchRequest,
  queryPlan: ResearchQuery[] = [],
): CandidateCollection {
  if (!Array.isArray(value)) return { candidates: [], duplicateUrl: 0, malformed: 0 };
  const seen = new Set<string>();
  const candidates: Candidate[] = [];
  let duplicateUrl = 0;
  let malformed = 0;

  for (const item of value) {
    if (!item || typeof item !== "object") continue;
    const result = item as TavilyResult & { __queryIndex?: number };
    if (typeof result.url !== "string" || typeof result.title !== "string") {
      malformed += 1;
      continue;
    }
    const dedupeKey = canonicalizeUrl(result.url);
    if (!dedupeKey) {
      malformed += 1;
      continue;
    }
    if (seen.has(dedupeKey)) {
      duplicateUrl += 1;
      continue;
    }
    seen.add(dedupeKey);

    const rawContent = typeof result.raw_content === "string" ? result.raw_content.trim() : "";
    const snippet = typeof result.content === "string" ? result.content.trim() : "";
    const title = result.title.trim();
    const sourceType = identifySourceType(result.url, title);
    const query = queryPlan[result.__queryIndex ?? 0];
    const evidenceCategory = inferEvidenceCategory(
      `${title} ${snippet || rawContent}`,
      query?.category,
    );
    const cleanedExcerptCandidate = cleanDisplayExcerpt(rawContent, false, title);
    const cleanedExcerpt = cleanedExcerptCandidate && !isNavigationHeavy(cleanedExcerptCandidate)
      ? cleanedExcerptCandidate
      : undefined;
    const snippetExcerpt = cleanDisplayExcerpt(snippet, true, title, false);
    const displayExcerpt = snippetExcerpt ?? cleanedExcerpt;
    const source: SourceReference = {
      id: "pending",
      url: result.url,
      title,
      publisher: getPublisher(result.url),
      ...(typeof result.published_date === "string" && result.published_date.trim()
        ? { publishedAt: result.published_date.trim() }
        : {}),
      contentKind: rawContent ? "retrieved" : "snippet",
      ...(displayExcerpt ? { excerpt: displayExcerpt } : {}),
      excerptKind: snippetExcerpt ? "snippet" : cleanedExcerpt ? "cleaned" : "limited",
      evidenceCategory,
      retrievalQuery: query?.query ?? "",
      ...(sourceType !== "other" ? { sourceType } : {}),
    };

    candidates.push({
      source,
      rawContent,
      score: scoreCandidate(source, request),
      coverageKey: buildCoverageKey(source),
    });
  }
  return { candidates, duplicateUrl, malformed };
}

function scoreCandidate(source: SourceReference, request?: ResearchRequest): number {
  const text = `${source.title} ${source.excerpt ?? ""}`.toLowerCase();
  const url = source.url.toLowerCase();
  let score = 0;
  const scopeTerms = request
    ? request.mode === "product"
      ? [request.product, request.industry ?? "", ...request.competitors]
      : [request.industry, ...request.companies]
    : [];
  if (scopeTerms.some((term) => term.trim() && text.includes(term.toLowerCase()))) score += 5;
  if (source.excerpt && source.excerpt.length >= 120) score += 2;
  if (source.sourceType === "community" || source.sourceType === "review") score += 3;
  if (source.sourceType === "news" || source.sourceType === "official" || source.sourceType === "analysis") score += 2;
  if (source.evidenceCategory === "customerVoice" || source.evidenceCategory === "productExperience") score += 2;
  if (/(like|love|enjoy|prefer|dislike|complaint|experience|review|comparison|quality|feature|workaround|launch|update|announcement|trend|market)/i.test(text)) score += 2;
  if (/(store|shopping|catalog|product listing|buy now|merchant|store profile)/i.test(text)) score -= 8;
  if (/(\/shop|\/store|\/products?\/|\/catalog|shopping)/i.test(url)) score -= 5;
  if (/(terms of service|privacy policy|shipping|returns|contact us|comment guidelines)/i.test(text)) score -= 8;
  if (request?.mode === "product" && source.evidenceCategory === "marketAnalysis") score -= 1;
  return score;
}

function matchesResearchScope(source: SourceReference, request: ResearchRequest): boolean {
  const text = normalizeText(`${source.title} ${source.excerpt ?? ""}`);
  const subjects = request.mode === "product"
    ? [request.product, request.industry ?? "", ...request.competitors]
    : [request.industry, ...request.companies];
  return subjects.some((subject) => {
    const tokens = normalizeText(subject).split(" ").filter((token) => token.length > 2);
    return tokens.length > 0 && tokens.every((token) => text.includes(token));
  });
}

function getMissingCategories(request: ResearchRequest, sources: SourceReference[]): EvidenceCategory[] {
  const available = new Set(sources.map((source) => source.evidenceCategory));
  return buildResearchQueryPlan(request)
    .map((query) => query.category)
    .filter((category, index, categories) => !available.has(category) && categories.indexOf(category) === index);
}

function hasAdequateCoverage(selection: TavilySearchOutput, missingCategories: EvidenceCategory[]): boolean {
  return selection.sourceEvidence.length >= RETRIEVAL_LIMITS.usefulSourceTarget ||
    (selection.sourceEvidence.length >= 10 && missingCategories.length <= 2);
}

function countCategories(sources: SourceReference[]): Partial<Record<EvidenceCategory, number>> {
  return sources.reduce<Partial<Record<EvidenceCategory, number>>>((counts, source) => {
    counts[source.evidenceCategory] = (counts[source.evidenceCategory] ?? 0) + 1;
    return counts;
  }, {});
}

function inferEvidenceCategory(text: string, plannedCategory?: EvidenceCategory): EvidenceCategory {
  const value = text.toLowerCase();
  if (/(stock|shares|valuation|earnings|investor|wall street|financial)/i.test(value)) return "marketAnalysis";
  if (/(employee|working at|workplace|job review|customer service representative)/i.test(value)) return "companyActivity";
  if (/(compare|versus| vs |alternative|dupe|competitor|prefer)/i.test(value)) return "comparisons";
  if (/(launch|announc|release|acquisition|partnership|earnings|developments?|upcoming|new line)/i.test(value)) return "developments";
  if (/(feature request|workaround|bug|integration|quality|fit|durability|complaint|experience|review)/i.test(value)) return "productExperience";
  return plannedCategory ?? "industryContext";
}

function isGenericOrUtility(source: SourceReference): boolean {
  const text = `${source.title} ${source.excerpt ?? ""}`.toLowerCase();
  const url = source.url.toLowerCase();
  return /(store|shopping|catalog|product listing|buy now|merchant|store profile|terms of service|privacy policy|shipping|returns|contact us)/i.test(text) ||
    /(\/shop|\/store|\/products?\/|\/catalog|shopping)/i.test(url);
}

const BOILERPLATE_PATTERN = /(skip to|open menu|open navigation|go to .*home|sign up|log in|advertisement|privacy preferences|privacy policy|terms of service|all rights reserved|copyright(?:\s+\d{4})?|cookie|follow us|people also ask|top posts|reply\s+share|sort by|collapse|expand|image \d|join the most real place|technical analysis|candlestick patterns|user rankings|forum discussions|recent sentiments|comment guidelines|legal disclosure|risk disclosure|contact us|shipping|returns|shop all|gift cards|editorial standards|review standards|see more jobs|slide)/i;

const NAVIGATION_MARKERS = [
  "learn topics",
  "language glossary",
  "authors",
  "media support",
  "recent research",
  "technology vendors",
  "newsletter",
  "more replies",
  "log in",
  "sign up",
];

function isNavigationHeavy(value: string): boolean {
  return NAVIGATION_MARKERS.filter((marker) => value.toLowerCase().includes(marker)).length >= 2;
}

function cleanDisplayExcerpt(
  value: string,
  allowShort = false,
  title?: string,
  stripMetadata = true,
): string | undefined {
  if (!value.trim()) return undefined;
  let text = value
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (title) {
    const escapedTitle = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    text = text.replace(new RegExp(escapedTitle, "ig"), "");
  }
  if (stripMetadata) {
    text = text.replace(/\breply\s+\d+\s+\d+\b/gi, "").replace(/\bdiscussion\s+(?=[A-Z])/gi, "");
  }
  text = text.replace(/\s+/g, " ").trim();
  text = text.replace(/\btitle:\s*/gi, "");
  const pieces = text.split(/(?<=[.!?])\s+|\s*\n\s*/)
    .map((piece) => piece.trim())
    .filter((piece) => (allowShort ? piece.length > 0 : piece.length > 20) && !BOILERPLATE_PATTERN.test(piece));
  const cleaned = pieces.join(" ").trim();
  return cleaned ? limitExcerpt(cleaned) : undefined;
}

function limitExcerpt(value: string): string {
  const maximum = 360;
  if (value.length <= maximum) return value;
  const candidate = value.slice(0, maximum);
  const boundary = Math.max(candidate.lastIndexOf("."), candidate.lastIndexOf("!"), candidate.lastIndexOf("?"));
  if (boundary >= 180) return candidate.slice(0, boundary + 1);
  const wordBoundary = candidate.lastIndexOf(" ");
  return `${candidate.slice(0, wordBoundary > 0 ? wordBoundary : maximum).trim()}…`;
}

function buildCoverageKey(source: SourceReference): string {
  if (source.sourceType === "community" || source.sourceType === "review") {
    return `${normalizeText(source.title)}|${normalizeText(source.excerpt ?? "").slice(0, 140)}`;
  }
  return normalizeText(source.excerpt ?? source.title).slice(0, 180);
}

function identifySourceType(url: string, title: string): SourceType {
  const text = `${url} ${title}`.toLowerCase();
  if (/(reddit|forum|community|discussion|\/r\/)/i.test(text)) return "community";
  if (/(review|tested|hands-on|experience|complaint)/i.test(text)) return "review";
  if (/(press|newsroom|investor|release|announcement|official)/i.test(text)) return "official";
  if (/(stock|financial|finance|markets?|valuation|equity|earnings)/i.test(text)) return "analysis";
  if (/(news|article|journal|report)/i.test(text)) return "news";
  return "other";
}

function countProviderResults(value: unknown): number {
  return Array.isArray(value) ? value.filter((item) => item && typeof item === "object").length : 0;
}

function looksLikeSpecificProduct(value: string): boolean {
  return /\s|\d|\b(pro|max|mini|air|series|model|edition)\b/i.test(value.trim());
}

function quote(value: string): string {
  return `"${value.replaceAll('"', "\\\"")}"`;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function canonicalizeUrl(value: string): string {
  try {
    const url = new URL(value);
    url.hash = "";
    for (const key of [...url.searchParams.keys()]) {
      if (key.toLowerCase().startsWith("utm_") || key.toLowerCase() === "ref") url.searchParams.delete(key);
    }
    return url.toString().replace(/\/$/, "").toLowerCase();
  } catch {
    return "";
  }
}

function getPublisher(value: string): string | undefined {
  try {
    const hostname = new URL(value).hostname.replace(/^www\./, "");
    const parts = hostname.split(".");
    if (parts.length <= 2) return hostname;
    const suffix = parts.slice(-2).join(".");
    return suffix === "co.uk" || suffix === "com.au"
      ? parts.slice(-3).join(".")
      : suffix;
  } catch {
    return undefined;
  }
}
