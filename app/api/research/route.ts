import { NextResponse } from "next/server";
import { parseResearchRequest, ResearchRequest } from "../../../lib/research-request";

export const runtime = "nodejs";

type SearchHit = { title: string; url: string; excerpt: string; publisher?: string };
type UseCase = "industry" | "product" | "company" | "comparison" | "differentiation" | "opportunity";
type StructuredSection = {
  title: string;
  paragraphs: string[];
  bullets: Array<{ text: string; sourceIds: string[] }>;
  subsections: Array<{ title: string; paragraphs: string[]; bullets: Array<{ text: string; sourceIds: string[] }> }>;
  table?: { columns: string[]; rows: string[][] };
};
type StructuredBrief = {
  executiveSummary: string;
  sections: StructuredSection[];
  limitations: string[];
};

const SECTION_PLANS: Record<UseCase, string[]> = {
  industry: ["Executive summary", "Market size and growth", "Key players", "Customers and buyers", "Industry dynamics and trends", "Challenges"],
  product: ["Executive summary", "Product overview", "Target customers and use cases", "Customer feedback and pain points", "Market positioning and alternatives", "Opportunities and risks"],
  company: ["Executive summary", "Company overview", "Strategy and products", "Customers and markets", "Recent activity and trends", "Risks and open questions"],
  comparison: ["Executive summary", "Feature overview", "Key players", "Side-by-side comparison", "Key differences and tradeoffs", "Customer experience", "Gaps and opportunities"],
  differentiation: ["Executive summary", "Competitive context and positioning", "Key differentiators", "Strengths and weaknesses", "Customer perception", "Areas to improve and differentiate"],
  opportunity: ["Executive summary", "Customer problem and evidence of demand", "Market timing and signals", "Competitive whitespace", "Opportunity size and fit", "Risks and unknowns", "Recommended next step"],
};

const STRUCTURED_OUTPUT_SCHEMA = {
  type: "object",
  properties: {
    executiveSummary: { type: "string" },
    sections: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          paragraphs: { type: "array", items: { type: "string" } },
          bullets: {
            type: "array",
            items: {
              type: "object",
              properties: { text: { type: "string" }, sourceIds: { type: "array", items: { type: "string" } } },
              required: ["text", "sourceIds"],
            },
          },
          subsections: {
            type: "array",
            items: {
              type: "object",
              properties: {
                title: { type: "string" },
                paragraphs: { type: "array", items: { type: "string" } },
                bullets: {
                  type: "array",
                  items: {
                    type: "object",
                    properties: { text: { type: "string" }, sourceIds: { type: "array", items: { type: "string" } } },
                    required: ["text", "sourceIds"],
                  },
                },
              },
              required: ["title", "paragraphs", "bullets"],
            },
          },
          table: {
            type: "object",
            properties: {
              columns: { type: "array", items: { type: "string" } },
              rows: { type: "array", items: { type: "array", items: { type: "string" } } },
            },
            required: ["columns", "rows"],
          },
        },
        required: ["title", "paragraphs", "bullets", "subsections"],
      },
    },
    limitations: { type: "array", items: { type: "string" } },
  },
  required: ["executiveSummary", "sections", "limitations"],
} as const;

export async function POST(request: Request) {
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const rawUseCase = body && typeof body === "object" && typeof (body as Record<string, unknown>).useCase === "string"
    ? (body as Record<string, unknown>).useCase as string
    : null;
  const useCase = isUseCase(rawUseCase) ? rawUseCase : null;
  const researchRequest = parseResearchRequest(normalizeUseCaseBody(body));
  if (!researchRequest) return NextResponse.json({ error: "Invalid research request." }, { status: 400 });

  const queries = buildQueries(researchRequest, useCase);
  let hits = rankSearchHits(dedupeHits((await Promise.all(queries.map(searchPublicWeb))).flat())).slice(0, 8);
  if (hits.length === 0) {
    hits = rankSearchHits(dedupeHits((await Promise.all(queries.map(searchBingNews))).flat())).slice(0, 8);
  }
  if (hits.length === 0) {
    hits = rankSearchHits(dedupeHits((await Promise.all(queries.map(searchWikipedia))).flat())).slice(0, 8);
  }
  if (hits.length === 0) return NextResponse.json({ error: "No public search results were available. Try again or broaden the scope." }, { status: 502 });

  const sourceEvidence = hits.map((hit, index) => ({
    id: "S" + (index + 1),
    url: hit.url,
    title: hit.title,
    publisher: hit.publisher ?? publisherFromUrl(hit.url),
    quality: sourceQuality(hit),
    contentKind: "snippet" as const,
    excerpt: hit.excerpt,
    excerptKind: "snippet" as const,
    sourceType: "other" as const,
    relevance: "moderate" as const,
    evidenceCategory: "industryContext" as const,
    retrievalQuery: queries[index % queries.length],
  }));

  const synthesis = await synthesizeWithOllama(researchRequest, sourceEvidence, useCase);
  if (!synthesis) return NextResponse.json({ error: "Horizon found sources but could not receive a response from Ollama. Confirm that ollama serve is running and that the configured model is installed." }, { status: 503 });
  if (synthesis.error) return NextResponse.json({ error: "Ollama returned an unusable brief: " + synthesis.error }, { status: 502 });

  const structuredBrief = validateStructuredBrief(synthesis.structured, useCase ?? (researchRequest.mode === "industry" ? "industry" : "product"), sourceEvidence.map((source) => source.id));
  if (!structuredBrief) return NextResponse.json({ error: "Ollama returned an incomplete structured brief. Retry the research." }, { status: 502 });

  const findings = structuredBrief.sections.flatMap((section, sectionIndex) => section.bullets.slice(0, 2).map((bullet, bulletIndex) => ({
    id: "finding-" + sectionIndex + "-" + bulletIndex,
    statement: section.title + ": " + bullet.text,
    evidence: bullet.sourceIds.filter((id) => sourceEvidence.some((source) => source.id === id)).map((sourceId) => ({ sourceId })),
    sentiment: "neutral" as const,
  }))).filter((finding) => finding.evidence.length > 0);

  return NextResponse.json({
    request: researchRequest,
    generatedAt: new Date().toISOString(),
    analysisStatus: "complete",
    analysisLimitations: structuredBrief.limitations,
    structuredBrief,
    briefing: {
      overview: { title: "Overview", summary: structuredBrief.executiveSummary, findings: findings.slice(0, 1) },
      recurringThemes: { title: "Recurring themes", summary: "Themes were synthesized from public search snippets and should be verified against the linked sources.", findings },
    },
    sourceEvidence,
    retrieval: retrievalStats(hits.length, queries.length),
  });
}

function normalizeUseCaseBody(value: unknown): unknown {
  if (!value || typeof value !== "object") return value;
  const candidate = value as Record<string, unknown>;
  if (candidate.mode) return value;
  const useCase = typeof candidate.useCase === "string" ? candidate.useCase : "";
  const company = typeof candidate.company === "string" ? candidate.company : "";
  const product = typeof candidate.product === "string" ? candidate.product : "";
  const industry = typeof candidate.industry === "string" ? candidate.industry : "";
  const competitors = typeof candidate.competitors === "string" ? candidate.competitors.split(",").map((item) => item.trim()).filter(Boolean) : [];
  const companies = typeof candidate.companies === "string" ? candidate.companies.split(",").map((item) => item.trim()).filter(Boolean) : [];
  if (useCase === "industry") return { mode: "industry", industry, companies };
  if (useCase === "comparison") return { mode: "product", product: typeof candidate.feature === "string" ? candidate.feature : "Feature comparison", industry: "feature comparison", competitors: companies };
  return { mode: "product", product: product || company, industry: industry || (useCase === "company" ? "company brief" : useCase === "differentiation" ? "competitive differentiation" : useCase === "opportunity" ? "opportunity research" : undefined), competitors };
}

function buildQueries(request: ResearchRequest, useCase: string | null): string[] {
  if (request.mode === "product") {
    const competitors = request.competitors.length ? " alternatives " + request.competitors.join(" ") : "";
    const focus = useCase === "company" ? "company strategy products leadership financial activity" : useCase === "differentiation" ? "positioning strengths weaknesses alternatives comparison" : useCase === "opportunity" ? "customer problem demand market gap growth signals competitors" : "customer experiences complaints praise reviews";
    const queries = [
      request.product + " " + focus,
      request.product + competitors + " comparison",
      request.product + " latest news product update market trend",
    ];
    if (useCase === "differentiation") queries.push(request.product + " customer reviews strengths weaknesses alternatives");
    if (useCase === "opportunity") queries.push(request.product + " unmet need customer demand market opportunity");
    return queries;
  }
  return [
    request.industry + " latest market news trends",
    request.industry + " customer needs problems",
    request.industry + " companies competitive landscape " + request.companies.join(" "),
  ];
}

async function searchPublicWeb(query: string): Promise<SearchHit[]> {
  try {
    const response = await fetch("https://html.duckduckgo.com/html/?q=" + encodeURIComponent(query), {
      headers: { "User-Agent": "Horizon educational prototype" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return [];
    const html = await response.text();
    const hits: SearchHit[] = [];
    const snippets = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)(?:<\/a>|<\/div>)/g)].map((match) => stripHtml(match[1] ?? ""));
    const pattern = /class="result__a"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g;
    for (const match of html.matchAll(pattern)) {
      const rawUrl = match[1];
      const rawTitle = match[2];
      if (!rawUrl || !rawTitle) continue;
      const url = normalizeSearchUrl(rawUrl);
      if (!url) continue;
      hits.push({ title: stripHtml(rawTitle), url, excerpt: snippets[hits.length] || "Search result summary was unavailable; verify the linked source directly." });
      if (hits.length >= 4) break;
    }
    return hits;
  } catch { return []; }
}

async function searchWikipedia(query: string): Promise<SearchHit[]> {
  try {
    const endpoint = "https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=" + encodeURIComponent(query);
    const response = await fetch(endpoint, {
      headers: { "User-Agent": "Horizon educational prototype" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return [];
    const payload = (await response.json()) as { query?: { search?: Array<{ pageid?: number; title?: string; snippet?: string }> } };
    return (payload.query?.search ?? []).flatMap((item) => {
      if (typeof item.pageid !== "number" || typeof item.title !== "string") return [];
      return [{
        title: item.title,
        url: "https://en.wikipedia.org/?curid=" + item.pageid,
        excerpt: stripHtml(item.snippet ?? "Wikipedia result; verify the article before relying on it."),
        publisher: "Wikipedia",
      }];
    });
  } catch {
    return [];
  }
}

async function searchBingNews(query: string): Promise<SearchHit[]> {
  try {
    const response = await fetch("https://www.bing.com/news/search?q=" + encodeURIComponent(query) + "&format=rss", {
      headers: { "User-Agent": "Horizon educational prototype" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) return [];
    const xml = await response.text();
    const hits: SearchHit[] = [];
    for (const match of xml.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>[\s\S]*?<link>([\s\S]*?)<\/link>[\s\S]*?<description>([\s\S]*?)<\/description>[\s\S]*?<\/item>/g)) {
      const title = stripHtml(match[1] ?? "");
      const url = unwrapBingUrl(decodeHtml(match[2] ?? "").trim());
      if (!title || !url) continue;
      const publisherMatch = match[0].match(/<source[^>]*>([\s\S]*?)<\/source>/i);
      const namespacedPublisherMatch = match[0].match(/<News:Source[^>]*>([\s\S]*?)<\/News:Source>/i);
      hits.push({ title, url, excerpt: stripHtml(match[3] ?? "News result; verify the linked article before relying on it."), publisher: namespacedPublisherMatch ? stripHtml(namespacedPublisherMatch[1]) : publisherMatch ? stripHtml(publisherMatch[1]) : undefined });
      if (hits.length >= 4) break;
    }
    return hits;
  } catch {
    return [];
  }
}

async function synthesizeWithOllama(request: ResearchRequest, sources: Array<{ id: string; title: string; url: string; excerpt?: string }>, useCase: string | null) {
  const sourceText = sources.map((source) => "[" + source.id + "] " + source.title + " (" + source.url + ")\n" + (source.excerpt ?? "")).join("\n\n");
  const mode = isUseCase(useCase) ? useCase : request.mode === "industry" ? "industry" : "product";
  const sectionPlan = SECTION_PLANS[mode];
  const prompt = [
    "You are Horizon, an evidence-first product and market research assistant.",
    "Use only the supplied search snippets. Do not invent facts or citations. Prefer named primary sources, official company or government pages, research firms, and reputable publishers. Treat company claims as company claims, not independent validation.",
    "Return JSON only with this shape: {\"executiveSummary\":\"...\",\"sections\":[{\"title\":\"...\",\"paragraphs\":[\"...\"],\"bullets\":[{\"text\":\"...\",\"sourceIds\":[\"S1\"]}],\"subsections\":[{\"title\":\"...\",\"paragraphs\":[\"...\"],\"bullets\":[{\"text\":\"...\",\"sourceIds\":[\"S1\"]}]}],\"table\":{\"columns\":[\"...\"],\"rows\":[[\"...\"]]} }],\"limitations\":[\"...\"]}.",
    "Use exactly these section titles and this order: " + sectionPlan.join(" | ") + ".",
    "Every factual paragraph, bullet, and table row must include supporting source IDs in the nearest bullet or subsection bullet. Use [] only when the supplied sources do not support a claim. Write a substantive brief: aim for 2 short, information-dense paragraphs per major section, with 2-4 sentences per paragraph, or a paragraph plus useful bullets/table when that format is more useful. Add implications, tradeoffs, and concrete details from the snippets. Do not pad thin evidence with generic language.",
    "Do not place one of the required top-level section titles inside another section's subsections. Use each planned title as its own top-level section.",
    "Do not repeat the same fact in multiple sections. Avoid generic praise, filler, and unsupported claims. Never write ‘The supplied sources did not provide enough evidence for this section.’ If evidence is partial, explain what the available sources do show, name the specific unresolved question, and identify what source would resolve it. Make each section useful to a product manager by explaining implications, tradeoffs, or what should be investigated next.",
    "For the Side-by-side comparison section, include a real table with columns and rows. For other sections, omit table unless it materially improves clarity.",
    "Research mode: " + mode + ". Tailor the content and decisions to that mode.",
    "Research request: " + JSON.stringify(request),
    "Sources:\n" + sourceText,
  ].join("\n\n");
  try {
    const response = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: process.env.OLLAMA_MODEL ?? "llama3.2:3b", prompt, stream: false, keep_alive: "10m", format: STRUCTURED_OUTPUT_SCHEMA, options: { temperature: 0.1, num_ctx: 8192, num_predict: 2600 } }),
      signal: AbortSignal.timeout(300_000),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as { response?: unknown };
    const parsed = parseModelJson(payload.response);
    if (!parsed) {
      const retry = await fetch("http://127.0.0.1:11434/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: process.env.OLLAMA_MODEL ?? "llama3.2:3b", prompt: prompt + "\n\nIMPORTANT: Return only one complete JSON object. Do not use Markdown, code fences, commentary, or truncated output.", stream: false, keep_alive: "10m", format: "json", options: { temperature: 0, num_ctx: 8192, num_predict: 1800 } }),
        signal: AbortSignal.timeout(120_000),
      });
      if (retry.ok) {
        const retryPayload = (await retry.json()) as { response?: unknown };
        const retryParsed = parseModelJson(retryPayload.response);
        if (retryParsed) return { structured: retryParsed };
      }
      return { error: "the model response was not valid JSON after a retry" };
    }
    return { structured: parsed };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "the Ollama request failed" };
  }
}

function parseModelJson(value: unknown): unknown | null {
  if (value && typeof value === "object") return value;
  if (typeof value !== "string") return null;
  const cleaned = value.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start < 0 || end <= start) return null;
    try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
  }
}

function isUseCase(value: string | null): value is UseCase {
  return value !== null && value in SECTION_PLANS;
}

function validateStructuredBrief(value: unknown, mode: UseCase, sourceIds: string[]): StructuredBrief | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;
  if (typeof candidate.executiveSummary !== "string" || !Array.isArray(candidate.sections)) return null;
  const sectionsByTitle = new Map<string, StructuredSection>();
  const validatedSections: StructuredSection[] = [];
  const plannedTitles = new Set(SECTION_PLANS[mode].map(normalizeSectionTitle));
  const allTopLevelTitles = new Set(Object.values(SECTION_PLANS).flat().map(normalizeSectionTitle));
  for (const sectionValue of candidate.sections) {
    const section = validateSection(sectionValue, sourceIds);
    if (section) {
      const nestedPlannedSections = section.subsections.filter((subsection) => plannedTitles.has(normalizeSectionTitle(subsection.title)));
      const cleanedSection = {
        ...section,
        subsections: section.subsections.filter((subsection) => !allTopLevelTitles.has(normalizeSectionTitle(subsection.title))),
      };
      validatedSections.push(cleanedSection);
      const sectionKey = normalizeSectionTitle(section.title);
      const existingSection = sectionsByTitle.get(sectionKey);
      if (!existingSection || !hasSectionContent(existingSection) || hasSectionContent(cleanedSection)) {
        sectionsByTitle.set(sectionKey, cleanedSection);
      }
      for (const subsection of nestedPlannedSections) {
        const key = normalizeSectionTitle(subsection.title);
        const nestedSection = { title: subsection.title, paragraphs: subsection.paragraphs, bullets: subsection.bullets, subsections: [] };
        const existingNestedSection = sectionsByTitle.get(key);
        if (!existingNestedSection || !hasSectionContent(existingNestedSection)) {
          sectionsByTitle.set(key, nestedSection);
        }
      }
    }
  }
  const sections = SECTION_PLANS[mode].map((title, index) => {
    const byTitle = sectionsByTitle.get(normalizeSectionTitle(title));
    if (byTitle) return { ...byTitle, title };
    const byPosition = validatedSections[index];
    if (byPosition) return { ...byPosition, title };
    return { title, paragraphs: ["Evidence gap: the current retrieval did not return a source that directly answers this question. Treat this section as an unresolved research question and verify it with a primary source before making a decision."], bullets: [], subsections: [] };
  });
  if (mode === "comparison") {
    const comparisonSection = sections.find((section) => normalizeSectionTitle(section.title) === "side by side comparison");
    if (!comparisonSection || (!comparisonSection.table && !comparisonSection.paragraphs.some(containsMarkdownTable))) return null;
  }
  const limitations = Array.isArray(candidate.limitations)
    ? candidate.limitations.filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    : [];
  return {
    executiveSummary: candidate.executiveSummary.trim(),
    sections,
    limitations: limitations.length > 0 ? limitations : ["Search results are snippets and should be verified against the linked sources."],
  };
}

function containsMarkdownTable(value: string) {
  const lines = value.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  return lines.some((line, index) => index > 0 && /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(line));
}

function hasSectionContent(section: StructuredSection) {
  return section.paragraphs.length > 0 || section.bullets.length > 0 || section.subsections.length > 0 || Boolean(section.table);
}

function dedupeHits(hits: SearchHit[]) {
  const seenUrls = new Set<string>();
  const seenTitles = new Set<string>();
  const seenPublishers = new Map<string, number>();
  return hits.filter((hit) => {
    const urlKey = hit.url.toLowerCase();
    const titleKey = hit.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
    const publisherKey = (hit.publisher ?? publisherFromUrl(hit.url)).toLowerCase();
    const publisherCount = seenPublishers.get(publisherKey) ?? 0;
    if (seenUrls.has(urlKey) || seenTitles.has(titleKey) || publisherCount >= 3) return false;
    seenUrls.add(urlKey);
    seenTitles.add(titleKey);
    seenPublishers.set(publisherKey, publisherCount + 1);
    return true;
  });
}

function rankSearchHits(hits: SearchHit[]) {
  return [...hits].sort((a, b) => sourceScore(b) - sourceScore(a));
}

function sourceScore(hit: SearchHit) {
  const host = hostname(hit.url);
  if (host.endsWith(".gov") || host.endsWith(".edu")) return 6;
  if (["who.int", "fda.gov", "sec.gov", "ftc.gov"].some((domain) => host === domain || host.endsWith("." + domain))) return 6;
  if (["apple.com", "samsung.com", "google.com", "oura.com", "whoop.com", "garmin.com", "notion.com", "atlassian.com"].some((domain) => host === domain || host.endsWith("." + domain))) return 5;
  if (["reuters.com", "ft.com", "wsj.com", "nytimes.com", "theguardian.com", "techcrunch.com", "wired.com"].some((domain) => host === domain || host.endsWith("." + domain))) return 4;
  if (host === "wikipedia.org" || host.endsWith(".wikipedia.org")) return 0;
  return 2;
}

function sourceQuality(hit: SearchHit) {
  const score = sourceScore(hit);
  return score >= 5 ? "primary or authoritative" : score >= 4 ? "reputable publisher" : score === 0 ? "reference only" : "public web result";
}

function hostname(url: string) {
  try { return new URL(url).hostname.replace(/^www\./, "").toLowerCase(); } catch { return ""; }
}

function normalizeSectionTitle(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function validateSection(value: unknown, sourceIds: string[]): StructuredSection | null {
  if (!value || typeof value !== "object") return null;
  const section = value as Record<string, unknown>;
  if (typeof section.title !== "string") return null;
  const paragraphs = stringArray(section.paragraphs);
  const bullets = bulletArray(section.bullets, sourceIds);
  const subsections = Array.isArray(section.subsections) ? section.subsections.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const subsection = item as Record<string, unknown>;
    if (typeof subsection.title !== "string") return [];
    return [{ title: subsection.title, paragraphs: stringArray(subsection.paragraphs), bullets: bulletArray(subsection.bullets, sourceIds) }];
  }) : [];
  const rawTable = section.table;
  const table = rawTable && typeof rawTable === "object"
    ? (() => {
        const candidate = rawTable as Record<string, unknown>;
        const columns = stringArray(candidate.columns);
        const rows = Array.isArray(candidate.rows) ? candidate.rows.filter((row): row is string[] => Array.isArray(row) && row.every((cell) => typeof cell === "string")) : [];
        return columns.length > 0 && rows.length > 0 ? { columns, rows } : undefined;
      })()
    : undefined;
  return { title: section.title, paragraphs, bullets, subsections, ...(table ? { table } : {}) };
}

function bulletArray(value: unknown, sourceIds: string[]) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const bullet = item as Record<string, unknown>;
    if (typeof bullet.text !== "string") return [];
    const references = Array.isArray(bullet.sourceIds) ? bullet.sourceIds.filter((id): id is string => typeof id === "string" && sourceIds.includes(id)) : [];
    return [{ text: bullet.text.trim(), sourceIds: references }];
  });
}

function stringArray(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((item) => item.trim()) : [];
}

function retrievalStats(count: number, queryCount: number) {
  return { retrievedCount: count, excludedCount: 0, displayedCount: count, repeatedCoverageCount: 0, limitedEvidence: true, exclusionReasons: { duplicateUrl: 0, repeatedCoverage: 0, outOfScope: 0, genericOrUtility: 0, insufficientContent: 0, lowRelevance: 0, malformed: 0, publisherDominance: 0 }, queryCount, failedQueryCount: 0, candidateCount: count, uniqueSourceCount: count, usefulByCategory: {}, communityCount: 0, newsAnalysisCount: count, limitedContentCount: count, duplicatedCoverageCount: 0 };
}

function stripHtml(value: string) { return decodeHtml(value.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()); }
function decodeHtml(value: string) { return value.replace(/&amp;/g, "&").replace(/&quot;/g, "\"").replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">"); }
function normalizeSearchUrl(rawUrl: string): string | null {
  const decoded = decodeHtml(rawUrl);
  const candidate = decoded.startsWith("//") ? "https:" + decoded : decoded;
  try {
    const parsed = new URL(candidate);
    const redirected = parsed.searchParams.get("uddg");
    return redirected && redirected.startsWith("http") ? redirected : candidate.startsWith("http") ? candidate : null;
  } catch {
    return null;
  }
}
function unwrapBingUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const article = parsed.searchParams.get("url");
    return article ? decodeURIComponent(article) : rawUrl.startsWith("http") ? rawUrl : null;
  } catch {
    return rawUrl.startsWith("http") ? rawUrl : null;
  }
}
function publisherFromUrl(url: string) { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return "Public web"; } }
