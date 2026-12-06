import "server-only";

export const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export type ProviderErrorCode =
  | "missing_key"
  | "timeout"
  | "rate_limited"
  | "provider"
  | "invalid_response"
  | "no_sources"
  | "validation"
  | "cancelled";

export class ProviderError extends Error {
  constructor(
    public code: ProviderErrorCode,
    message: string,
    public retryable = true,
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export type ResearchSettings = {
  apiKey: string;
  model: string;
  fallbackModel: string;
  searchEngine: string;
  maxResults: number;
  appUrl: string;
};

export function readSettings(env: NodeJS.ProcessEnv = process.env): ResearchSettings {
  // OPENROUTER_API_KEY2 holds the rotated key; it wins over the original variable when both are set.
  const apiKey = env.OPENROUTER_API_KEY2?.trim() || env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    throw new ProviderError(
      "missing_key",
      "Live research is not configured on this deployment. Open a sample brief instead.",
      false,
    );
  }
  return {
    apiKey,
    model: env.OPENROUTER_MODEL?.trim() || "google/gemini-3.5-flash",
    fallbackModel: env.OPENROUTER_FALLBACK_MODEL?.trim() || "anthropic/claude-sonnet-5",
    searchEngine: env.OPENROUTER_SEARCH_ENGINE?.trim() || "exa",
    maxResults: clampInt(env.OPENROUTER_SEARCH_RESULTS, 6, 2, 10),
    appUrl: env.NEXT_PUBLIC_SITE_URL?.trim() || "https://horizon-research.vercel.app",
  };
}

function clampInt(value: string | undefined, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

export type UrlCitation = { url: string; title?: string; content?: string };

export type ChatResult = {
  content: string;
  finishReason?: string;
  usage?: Record<string, unknown>;
  citations: UrlCitation[];
  model: string;
  costUsd?: number;
};

export type Fetcher = typeof fetch;

/** One bounded call to OpenRouter. No internal retries: the engine decides on fallback. */
export async function callOpenRouter(
  settings: ResearchSettings,
  body: Record<string, unknown>,
  options: { timeoutMs: number; signal?: AbortSignal; fetcher?: Fetcher },
): Promise<ChatResult> {
  const fetcher = options.fetcher ?? fetch;
  const timeout = AbortSignal.timeout(options.timeoutMs);
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout;

  let response: Response;
  try {
    response = await fetcher(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${settings.apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": settings.appUrl,
        "X-Title": "Horizon",
      },
      body: JSON.stringify({ ...body, usage: { include: true } }),
      signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw new ProviderError("cancelled", "Research was cancelled.", false);
    if (timeout.aborted || (error instanceof Error && error.name === "TimeoutError")) {
      throw new ProviderError("timeout", "The research service took too long to respond.");
    }
    throw new ProviderError("provider", "The research service could not be reached.");
  }

  if (response.status === 429) {
    throw new ProviderError("rate_limited", "The research service is busy. Wait a minute and try again.");
  }
  if (response.status === 401 || response.status === 403) {
    throw new ProviderError("provider", "The research service rejected this deployment's credentials.", false);
  }
  if (response.status === 402) {
    throw new ProviderError("provider", "The research budget for this demo has been used up.", false);
  }
  if (!response.ok) {
    throw new ProviderError("provider", `The research service returned an error (${response.status}).`);
  }

  let payload: unknown;
  try {
    payload = await response.json();
  } catch {
    throw new ProviderError("invalid_response", "The research service returned an unreadable response.");
  }
  return parseChatPayload(payload);
}

export function parseChatPayload(payload: unknown): ChatResult {
  const data = payload as {
    model?: string;
    error?: { message?: string };
    usage?: { cost?: number } & Record<string, unknown>;
    choices?: Array<{
      finish_reason?: string;
      message?: {
        content?: string | null;
        annotations?: Array<{ type?: string; url_citation?: UrlCitation }>;
      };
    }>;
  };
  if (data?.error) throw new ProviderError("provider", "The research service reported an error.");
  const message = data?.choices?.[0]?.message;
  if (!message) throw new ProviderError("invalid_response", "The research service returned no answer.");
  const citations = (message.annotations ?? [])
    .filter((item) => item?.type === "url_citation" && typeof item.url_citation?.url === "string")
    .map((item) => item.url_citation as UrlCitation);
  return {
    content: typeof message.content === "string" ? message.content : "",
    citations,
    model: data.model ?? "unknown",
    finishReason: data.choices?.[0]?.finish_reason,
    usage: data.usage,
    costUsd: typeof data.usage?.cost === "number" ? data.usage.cost : undefined,
  };
}
