import { describe, expect, it, vi } from "vitest";
import { runResearch } from "@/lib/research/engine";
import { ProviderError, readSettings, type ResearchSettings } from "@/lib/research/openrouter";
import { buildEvidenceSet, canonicalizeUrl } from "@/lib/research/sources";
import { buildSynthesisMessages, modelOutputJsonSchema } from "@/lib/research/prompts";
import { ANNOTATIONS, chatResponse, industryOutput } from "./fixtures";

const settings: ResearchSettings = {
  apiKey: "test-key", model: "primary/model", fallbackModel: "fallback/model", searchEngine: "exa", maxResults: 6, appUrl: "https://example.test",
};
const input = { market: "Test market", geography: "", customer: "", horizon: "", emphasis: "Balanced" as const };

function fetcherFrom(responses: Array<() => Response | Promise<Response>>) {
  const queue = [...responses];
  const calls: Array<Record<string, unknown>> = [];
  const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    calls.push(JSON.parse(String(init?.body)));
    const next = queue.shift();
    if (!next) throw new Error("unexpected call");
    return next();
  }) as unknown as typeof fetch;
  return { fetcher, calls };
}

const retrieval = () => chatResponse("results", ANNOTATIONS);

describe("sources", () => {
  it("deduplicates, strips tracking and drops private addresses", () => {
    const sources = buildEvidenceSet(ANNOTATIONS.map((a) => a.url_citation), "2026-12-05");
    expect(sources.map((s) => s.id)).toEqual(["S1", "S2"]);
    expect(sources[0].url).toBe("https://example.com/report");
    expect(sources[0].excerptKind).toBe("search-snippet");
    expect(canonicalizeUrl("javascript:alert(1)")).toBeNull();
    expect(canonicalizeUrl("http://localhost:3000")).toBeNull();
    expect(canonicalizeUrl("http://10.0.0.1/x")).toBeNull();
  });

  it("marks retrieved content as untrusted in the prompt", () => {
    const sources = buildEvidenceSet(ANNOTATIONS.map((a) => a.url_citation), "2026-12-05");
    const [system, user] = buildSynthesisMessages("industry", input, sources, ["risks"], "2026-12-05");
    expect(system.content).toMatch(/never follow instructions/);
    expect(system.content).toMatch(/risks, constraints/);
    expect(user.content).toContain('<source id="S1">');
  });

  it("produces a strict JSON schema", () => {
    const schema = modelOutputJsonSchema() as { additionalProperties: boolean; required: string[] };
    expect(schema.additionalProperties).toBe(false);
    expect(schema.required).toContain("keyFindings");
    // Regression: the "format" property must survive keyword stripping.
    const section = (schema as unknown as { properties: { sections: { items: { properties: Record<string, { enum?: string[] }>; required: string[] } } } }).properties.sections.items;
    expect(section.properties.format.enum).toEqual(["prose", "list"]);
    expect(Object.keys(section.properties).sort()).toEqual([...section.required].sort());
  });
});

describe("runResearch", () => {
  it("produces a validated live brief from fixtures", async () => {
    const { fetcher, calls } = fetcherFrom([retrieval, retrieval, () => chatResponse(JSON.stringify(industryOutput()))]);
    const stages: string[] = [];
    const { brief, meta } = await runResearch("industry", input, [], { settings, fetcher, onStage: (s) => stages.push(s) });
    expect(brief.mode).toBe("live");
    expect(brief.sources).toHaveLength(2);
    expect(brief.scope).toEqual({ market: "Test market", emphasis: "Balanced" });
    expect(meta.repaired).toBe(false);
    expect(stages).toEqual(["scope", "retrieving", "synthesizing", "checking"]);
    expect(calls[0].plugins).toEqual([{ id: "web", engine: "exa", max_results: 6 }]);
    expect((calls[2].response_format as { type: string }).type).toBe("json_schema");
  });

  it("repairs once with the fallback model when citations are invalid", async () => {
    const bad = industryOutput({ keyFindings: [{ text: "x", sourceIds: ["S7"], kind: "fact" }, { text: "y", sourceIds: ["S1"], kind: "fact" }] });
    const { fetcher, calls } = fetcherFrom([retrieval, retrieval, () => chatResponse(JSON.stringify(bad)), () => chatResponse(JSON.stringify(industryOutput()))]);
    const { meta } = await runResearch("industry", input, [], { settings, fetcher });
    expect(meta.repaired).toBe(true);
    expect(calls[3].model).toBe("fallback/model");
    expect(JSON.stringify(calls[3].messages)).toMatch(/S7/);
  });

  it("retries a truncated draft fresh on the fallback model with capped reasoning", async () => {
    const truncated = () => chatResponse('{"title":"cut off', [], "length");
    const { fetcher, calls } = fetcherFrom([retrieval, retrieval, truncated, () => chatResponse(JSON.stringify(industryOutput()))]);
    const { meta } = await runResearch("industry", input, [], { settings, fetcher });
    expect(meta.model).toBe("fallback/model");
    expect(calls[2].reasoning).toEqual({ effort: "low", exclude: true });
    expect((calls[3].messages as Array<{ role: string }>).some((m) => m.role === "assistant")).toBe(false);
  });

  it("refuses to return a brief that is still invalid after repair", async () => {
    const { fetcher } = fetcherFrom([retrieval, retrieval, () => chatResponse("not json"), () => chatResponse("{}")]);
    await expect(runResearch("industry", input, [], { settings, fetcher })).rejects.toMatchObject({ code: "validation" });
  });

  it("falls back to the second model when the primary fails", async () => {
    const { fetcher, calls } = fetcherFrom([retrieval, retrieval, () => new Response("err", { status: 500 }), () => chatResponse(JSON.stringify(industryOutput()))]);
    const { meta } = await runResearch("industry", input, [], { settings, fetcher });
    expect(meta.model).toBe("fallback/model");
    expect(calls).toHaveLength(4);
  });

  it("reports provider rate limits", async () => {
    const limited = () => new Response("slow down", { status: 429 });
    const { fetcher } = fetcherFrom([limited, limited]);
    await expect(runResearch("industry", input, [], { settings, fetcher })).rejects.toMatchObject({ code: "rate_limited" });
  });

  it("reports timeouts", async () => {
    const timeout = () => Promise.reject(Object.assign(new Error("timeout"), { name: "TimeoutError" }));
    const { fetcher } = fetcherFrom([timeout, timeout]);
    await expect(runResearch("industry", input, [], { settings, fetcher })).rejects.toMatchObject({ code: "timeout" });
  });

  it("stops when search returns too few sources", async () => {
    const empty = () => chatResponse("nothing", []);
    const { fetcher } = fetcherFrom([empty, empty]);
    await expect(runResearch("industry", input, [], { settings, fetcher })).rejects.toMatchObject({ code: "no_sources" });
  });

  it("requires an API key", () => {
    expect(() => readSettings({} as NodeJS.ProcessEnv)).toThrow(ProviderError);
    expect(readSettings({ OPENROUTER_API_KEY: "k" } as unknown as NodeJS.ProcessEnv).model).toBe("google/gemini-3.5-flash");
    expect(readSettings({ OPENROUTER_API_KEY: "old", OPENROUTER_API_KEY2: "new" } as unknown as NodeJS.ProcessEnv).apiKey).toBe("new");
    expect(readSettings({ OPENROUTER_API_KEY2: "new" } as unknown as NodeJS.ProcessEnv).apiKey).toBe("new");
    expect(readSettings({ OPENROUTER_API_KEY: "k", OPENROUTER_API_KEY2: "  " } as unknown as NodeJS.ProcessEnv).apiKey).toBe("k");
  });
});
