import { GoogleGenAI, ThinkingLevel } from "@google/genai";

export type GeminiErrorCode =
  | "GEMINI_NOT_CONFIGURED"
  | "GEMINI_QUOTA"
  | "GEMINI_UNAVAILABLE"
  | "GEMINI_TIMEOUT"
  | "GEMINI_FAILURE";

export type GeminiAnalysisStage = "extraction" | "synthesis";

export class GeminiProviderError extends Error {
  constructor(
    message: string,
    public readonly code: GeminiErrorCode,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "GeminiProviderError";
  }
}

export type GeminiModelCaller = (input: string, signal: AbortSignal) => Promise<string>;

export type GeminiRetryOptions = {
  timeoutMs: number;
  maxRetries: number;
  signal?: AbortSignal;
  baseDelayMs?: number;
  maxDelayMs?: number;
};

export function createGeminiModelCaller(options: {
  model?: string;
  stage: GeminiAnalysisStage;
  systemInstruction: string;
  schema: unknown;
  maxOutputTokens: number;
  timeoutMs: number;
}): GeminiModelCaller {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = options.model ?? process.env.GEMINI_MODEL;
  if (!apiKey || !model) {
    throw new GeminiProviderError(
      "Gemini analysis is not configured on the server.",
      "GEMINI_NOT_CONFIGURED",
    );
  }

  const client = new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: options.timeoutMs,
      retryOptions: {
        attempts: 1,
        httpStatusCodes: [],
      },
    },
  });
  return async (input, signal) => {
    try {
      const response = await client.models.generateContent({
        model,
        contents: input,
        config: {
          systemInstruction: options.systemInstruction,
          responseMimeType: "application/json",
          responseJsonSchema: options.schema,
          maxOutputTokens: options.maxOutputTokens,
          ...(supportsLowThinking(model)
            ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }
            : {}),
          abortSignal: signal,
        },
      });
      return response.text ?? "";
    } catch (error) {
      throw normalizeGeminiError(error, options.timeoutMs, options.stage);
    }
  };
}

function supportsLowThinking(model: string): boolean {
  return model.toLowerCase().includes("gemini-3.5-flash-lite");
}

function normalizeGeminiError(
  error: unknown,
  timeoutMs: number,
  stage: GeminiAnalysisStage,
): GeminiProviderError {
  if (error instanceof GeminiProviderError) return error;
  if (error instanceof Error && (error.name === "AbortError" || /aborted|timeout/i.test(error.message))) {
    logGeminiDiagnostic(stage, "GEMINI_TIMEOUT", error, 408);
    return new GeminiProviderError(
      `Gemini analysis timed out after ${timeoutMs}ms.`,
      "GEMINI_TIMEOUT",
      408,
    );
  }

  const status = getStatus(error);
  if (status === 408) {
    logGeminiDiagnostic(stage, "GEMINI_TIMEOUT", error, status);
    return new GeminiProviderError(
      `Gemini analysis timed out after ${timeoutMs}ms.`,
      "GEMINI_TIMEOUT",
      status,
    );
  }
  if (status === 429 || /quota|rate limit|resource exhausted/i.test(getMessage(error))) {
    logGeminiDiagnostic(stage, "GEMINI_QUOTA", error, 429);
    return new GeminiProviderError(
      "Gemini quota or rate limit was reached. Please try again later.",
      "GEMINI_QUOTA",
      429,
    );
  }
  if (status === 503) {
    logGeminiDiagnostic(stage, "GEMINI_UNAVAILABLE", error, status);
    return new GeminiProviderError(
      "Gemini is temporarily unavailable due to high demand. Please try again shortly.",
      "GEMINI_UNAVAILABLE",
      status,
    );
  }
  logGeminiDiagnostic(stage, "GEMINI_FAILURE", error, status);
  return new GeminiProviderError(
    "Gemini analysis could not be completed.",
    "GEMINI_FAILURE",
    status,
  );
}

export async function callGeminiWithRetry(
  callModel: GeminiModelCaller,
  input: string,
  options: GeminiRetryOptions,
): Promise<string> {
  const maxAttempts = Math.max(1, Math.floor(options.maxRetries) + 1);
  const baseDelayMs = options.baseDelayMs ?? 250;
  const maxDelayMs = options.maxDelayMs ?? 2_000;
  const deadline = Date.now() + options.timeoutMs;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (options.signal?.aborted) throw abortError();
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw lastError instanceof Error ? lastError : timeoutError(options.timeoutMs);

    const controller = new AbortController();
    const abortParent = () => controller.abort();
    options.signal?.addEventListener("abort", abortParent, { once: true });
    const timeout = setTimeout(() => controller.abort(), remaining);
    try {
      return await callModel(input, controller.signal);
    } catch (error) {
      lastError = error;
      if (options.signal?.aborted) throw abortError();
      if (!isRetryableGeminiError(error) || attempt === maxAttempts - 1) throw error;

      const delay = Math.min(
        maxDelayMs,
        baseDelayMs * (2 ** attempt) + Math.floor(Math.random() * Math.max(baseDelayMs, 1)),
      );
      if (Date.now() + delay >= deadline) throw error;
      await wait(delay, options.signal);
    } finally {
      clearTimeout(timeout);
      options.signal?.removeEventListener("abort", abortParent);
    }
  }

  throw lastError instanceof Error ? lastError : timeoutError(options.timeoutMs);
}

function isRetryableGeminiError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const status = getStatus(error);
  return status === 408 || (typeof status === "number" && status >= 500);
}

function wait(delayMs: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, delayMs);
    const abort = () => {
      clearTimeout(timer);
      reject(abortError());
    };
    signal?.addEventListener("abort", abort, { once: true });
  });
}

function abortError(): Error {
  const error = new Error("Gemini analysis was cancelled.");
  error.name = "AbortError";
  return error;
}

function timeoutError(timeoutMs: number): GeminiProviderError {
  return new GeminiProviderError(
    `Gemini analysis timed out after ${timeoutMs}ms.`,
    "GEMINI_TIMEOUT",
    408,
  );
}

export function logGeminiDiagnostic(
  stage: GeminiAnalysisStage,
  category: GeminiErrorCode | "INVALID_OUTPUT",
  error: unknown,
  status?: number,
): void {
  const message = sanitizeDiagnosticMessage(error instanceof Error ? error.message : String(error));
  console.error("[horizon] Gemini diagnostic", JSON.stringify({
    stage,
    status: status ?? getStatus(error) ?? null,
    category,
    message,
  }));
}

function sanitizeDiagnosticMessage(value: string): string {
  const withoutConfiguredSecret = process.env.GEMINI_API_KEY
    ? value.split(process.env.GEMINI_API_KEY).join("[redacted-key]")
    : value;
  return withoutConfiguredSecret
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, "[redacted-key]")
    .replace(/(api[_-]?key|authorization|bearer)\s*[:=]\s*[^\s,;]+/gi, "$1=[redacted]")
    .replace(/[\r\n\t]+/g, " ")
    .slice(0, 300);
}

function getStatus(error: unknown): number | undefined {
  if (!error || typeof error !== "object") return undefined;
  const value = error as { status?: unknown; statusCode?: unknown; code?: unknown };
  return typeof value.status === "number"
    ? value.status
    : typeof value.statusCode === "number"
      ? value.statusCode
      : typeof value.code === "number"
        ? value.code
        : undefined;
}

function getMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
