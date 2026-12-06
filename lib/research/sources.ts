import type { Source } from "./schemas";
import type { ResearchInput } from "./schemas";
import type { ResearchType } from "./types";
import type { UrlCitation } from "./openrouter";

export const MAX_SOURCES = 12;
const MAX_EXCERPT = 700;

/** Two complementary search queries per brief: one for official/market facts, one for independent evidence. */
export function buildSearchQueries(type: ResearchType, input: ResearchInput): string[] {
  const v = input as Record<string, string | string[]>;
  const s = (key: string) => (typeof v[key] === "string" ? (v[key] as string) : "");
  const l = (key: string) => (Array.isArray(v[key]) ? (v[key] as string[]).join(", ") : "");
  const where = (key = "geography") => (s(key) ? ` in ${s(key)}` : "");

  switch (type) {
    case "industry":
      return [
        `${s("market")} market size growth forecast${where()} report`,
        `${s("market")} industry trends major companies customers challenges${where()}`,
      ];
    case "product":
      return [
        `${s("company")} ${s("product")} features pricing official`,
        `${s("company")} ${s("product")} review customer complaints alternatives`,
      ];
    case "company":
      return [
        `${s("company")} business model revenue annual report investor relations${s("area") ? ` ${s("area")}` : ""}`,
        `${s("company")} strategy recent news competitors${where()}`,
      ];
    case "feature":
      return [
        `${s("feature")} comparison ${l("products")}`.trim(),
        `${s("feature")} review ${l("criteria")} ${s("segment")}`.trim(),
      ];
    case "differentiation":
      return [
        `${s("subject")} vs ${l("competitors") || "competitors"} comparison`,
        `${s("subject")} customer reviews positioning ${s("segment")}`.trim(),
      ];
    case "opportunity":
      return [
        `${s("area")} customer problems survey ${s("users")}`.trim(),
        `${s("area")} existing tools market trends${where()}`,
      ];
  }
}

const BLOCKED_HOSTS = /^(localhost|.*\.local|.*\.internal|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|0\.|169\.254\.|\[?::1\]?$|\[?fc|\[?fd)/i;

/** Only public http(s) URLs that came from search metadata are accepted. Tracking parameters are removed. */
export function canonicalizeUrl(raw: string): string | null {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password) return null;
  if (BLOCKED_HOSTS.test(url.hostname)) return null;
  url.hash = "";
  for (const key of Array.from(url.searchParams.keys())) {
    if (/^(utm_|fbclid|gclid|mc_|ref$|ref_src)/i.test(key)) url.searchParams.delete(key);
  }
  return url.toString().replace(/\/$/, "");
}

export function publisherFromUrl(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Public web";
  }
}

export function cleanExcerpt(value: string | undefined): string {
  if (!value) return "";
  const text = value
    .replace(/<[^>]*>/g, " ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#*_`>|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= MAX_EXCERPT) return text;
  const cut = text.slice(0, MAX_EXCERPT);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}

/** Turns search annotations into a deduplicated evidence set with stable IDs S1..Sn. */
export function buildEvidenceSet(citations: UrlCitation[], retrievedAt: string): Source[] {
  const seen = new Map<string, Source>();
  for (const citation of citations) {
    const url = canonicalizeUrl(citation.url);
    if (!url) continue;
    const key = url.toLowerCase().replace(/^https?:\/\//, "");
    const excerpt = cleanExcerpt(citation.content);
    const existing = seen.get(key);
    if (existing) {
      if (excerpt.length > existing.excerpt.length) existing.excerpt = excerpt;
      continue;
    }
    if (seen.size >= MAX_SOURCES) break;
    seen.set(key, {
      id: "",
      title: cleanExcerpt(citation.title).slice(0, 280) || publisherFromUrl(url),
      url,
      publisher: publisherFromUrl(url),
      retrievedAt,
      excerpt,
      excerptKind: "search-snippet",
    });
  }
  return Array.from(seen.values()).map((source, index) => ({ ...source, id: `S${index + 1}` }));
}
