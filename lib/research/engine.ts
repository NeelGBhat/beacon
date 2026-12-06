import "server-only";
import { buildEvidenceSet, buildSearchQueries } from "./sources";
import {
  buildRepairMessage,
  buildRetrievalMessages,
  buildSynthesisMessages,
  modelOutputJsonSchema,
} from "./prompts";
import {
  callOpenRouter,
  ProviderError,
  type ChatMessage,
  type ChatResult,
  type Fetcher,
  type ResearchSettings,
} from "./openrouter";
import type { Brief, PreferenceKey, ResearchInput } from "./schemas";
import { RESEARCH_CONFIG, type ResearchType } from "./types";
import { validateModelOutput } from "./validation";

export type Stage = "scope" | "retrieving" | "synthesizing" | "checking" | "repairing";

export type EngineDeps = {
  settings: ResearchSettings;
  fetcher?: Fetcher;
  signal?: AbortSignal;
  now?: () => Date;
  onStage?: (stage: Stage, detail?: Record<string, unknown>) => void;
};

export type ResearchMeta = {
  model: string;
  sourceCount: number;
  repaired: boolean;
  latencyMs: number;
  costUsd?: number;
};

const RETRIEVAL_TIMEOUT_MS = 40_000;
const SYNTHESIS_TIMEOUT_MS = 75_000;
// Reasoning models spend output tokens thinking; effort "low" caps that share of the budget.
const SYNTHESIS_MAX_TOKENS = 12_000;
const REASONING = { effort: "low", exclude: true } as const;

/**
 * The research pipeline: scope, one retrieval stage, one synthesis, validation,
 * and at most one repair or fallback call. No loops beyond that.
 */
export async function runResearch(
  type: ResearchType,
  input: ResearchInput,
  preferences: PreferenceKey[],
  deps: EngineDeps,
): Promise<{ brief: Brief; meta: ResearchMeta }> {
  const started = Date.now();
  const now = deps.now ?? (() => new Date());
  const { settings } = deps;
  const call = (body: Record<string, unknown>, timeoutMs: number) =>
    callOpenRouter(settings, body, { timeoutMs, signal: deps.signal, fetcher: deps.fetcher });
  let cost = 0;
  const track = (result: ChatResult) => {
    cost += result.costUsd ?? 0;
    return result;
  };

  deps.onStage?.("scope");

  // Stage B: bounded retrieval, two queries in parallel.
  deps.onStage?.("retrieving");
  const queries = buildSearchQueries(type, input);
  const retrieval = await Promise.allSettled(
    queries.map((query) =>
      call(
        {
          model: settings.model,
          messages: buildRetrievalMessages(query),
          plugins: [{ id: "web", engine: settings.searchEngine, max_results: settings.maxResults }],
          max_tokens: 800,
          reasoning: REASONING,
          temperature: 0,
        },
        RETRIEVAL_TIMEOUT_MS,
      ).then(track),
    ),
  );
  const fulfilled = retrieval.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
  if (fulfilled.length === 0) {
    const reason = retrieval.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    throw reason?.reason instanceof ProviderError
      ? reason.reason
      : new ProviderError("provider", "Public sources could not be retrieved.");
  }
  const createdAt = now().toISOString();
  const sources = buildEvidenceSet(
    fulfilled.flatMap((r) => r.citations),
    createdAt.slice(0, 10),
  );
  if (sources.length < 2) {
    throw new ProviderError(
      "no_sources",
      "Horizon could not find enough public sources for this scope. Try a broader or more common name.",
    );
  }
  const sourceIds = sources.map((s) => s.id);
  const excerpts = Object.fromEntries(sources.map((s) => [s.id, s.excerpt]));

  // Stage C: structured synthesis.
  deps.onStage?.("synthesizing", { sourceCount: sources.length });
  const messages: ChatMessage[] = buildSynthesisMessages(type, input, sources, preferences, createdAt.slice(0, 10));
  const synthesisBody = (model: string, msgs: ChatMessage[]) => ({
    model,
    messages: msgs,
    response_format: {
      type: "json_schema",
      json_schema: { name: "research_brief", strict: true, schema: modelOutputJsonSchema() },
    },
    max_tokens: SYNTHESIS_MAX_TOKENS,
    reasoning: REASONING,
    temperature: 0.2,
  });

  let usedModel = settings.model;
  let first: ChatResult;
  let usedFallback = false;
  try {
    first = track(await call(synthesisBody(settings.model, messages), SYNTHESIS_TIMEOUT_MS));
  } catch (error) {
    if (error instanceof ProviderError && (error.code === "cancelled" || !error.retryable)) throw error;
    // Bounded fallback: one call to the fallback model.
    usedFallback = true;
    usedModel = settings.fallbackModel;
    first = track(await call(synthesisBody(settings.fallbackModel, messages), SYNTHESIS_TIMEOUT_MS));
  }

  // Stage D: validation, then at most one repair or fresh fallback call.
  deps.onStage?.("checking");
  const firstJson = parseJson(first.content);
  let result = validateModelOutput(firstJson, type, sourceIds, excerpts);
  let repaired = false;
  if (!result.ok) {
    console.warn("[research] draft invalid", { model: first.model, finish: first.finishReason, chars: first.content.length, errors: result.errors });
  }
  if (!result.ok && !usedFallback) {
    deps.onStage?.("repairing", { issues: result.errors.length });
    repaired = true;
    usedModel = settings.fallbackModel;
    // A truncated or unreadable draft cannot be repaired, so start fresh on the fallback model.
    const unreadable = firstJson === null || first.finishReason === "length";
    const retryMessages: ChatMessage[] = unreadable
      ? messages
      : [...messages, { role: "assistant", content: first.content.slice(0, 30_000) }, buildRepairMessage(result.errors)];
    const second = track(await call(synthesisBody(settings.fallbackModel, retryMessages), SYNTHESIS_TIMEOUT_MS));
    result = validateModelOutput(parseJson(second.content), type, sourceIds, excerpts);
    if (!result.ok) {
      console.warn("[research] retry invalid", { model: second.model, finish: second.finishReason, chars: second.content.length, errors: result.errors });
    }
  }
  if (!result.ok) {
    throw new ProviderError(
      "validation",
      "The draft brief did not pass Horizon's citation checks, so it was not shown. Try again.",
    );
  }

  const brief: Brief = {
    ...result.output,
    id: `brief-${crypto.randomUUID()}`,
    type,
    createdAt,
    scope: scopeRecord(type, input),
    sources,
    mode: "live",
    model: usedModel,
  };
  return {
    brief,
    meta: {
      model: usedModel,
      sourceCount: sources.length,
      repaired,
      latencyMs: Date.now() - started,
      costUsd: cost || undefined,
    },
  };
}

export function parseJson(content: string): unknown {
  const trimmed = content.trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "");
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(trimmed.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
}

function scopeRecord(type: ResearchType, input: ResearchInput): Record<string, string> {
  const record: Record<string, string> = {};
  for (const field of RESEARCH_CONFIG[type].fields) {
    const value = (input as Record<string, unknown>)[field.name];
    const text = Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : "";
    if (text) record[field.name] = text;
  }
  return record;
}
