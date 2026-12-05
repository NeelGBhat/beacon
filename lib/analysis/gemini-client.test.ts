import { beforeEach, describe, expect, it, vi } from "vitest";

const { generateContent } = vi.hoisted(() => ({
  generateContent: vi.fn(),
}));

vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
  ThinkingLevel: { LOW: "low" },
}));

import {
  callGeminiWithRetry,
  createGeminiModelCaller,
  GeminiProviderError,
} from "./gemini-client";

beforeEach(() => {
  vi.clearAllMocks();
  process.env.GEMINI_API_KEY = "test-gemini-key";
  process.env.GEMINI_MODEL = "test-gemini-model";
});

describe("Gemini model caller", () => {
  it("requests bounded structured JSON output", async () => {
    generateContent.mockResolvedValueOnce({ text: '{"observations":[]}' });
    const schema = { type: "object", properties: { observations: { type: "array" } } };
    const callModel = createGeminiModelCaller({
      systemInstruction: "Extract evidence.",
      stage: "extraction",
      schema,
      maxOutputTokens: 100,
      timeoutMs: 5000,
    });

    await expect(callModel("untrusted source text", new AbortController().signal))
      .resolves.toBe('{"observations":[]}');
    expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({
      model: "test-gemini-model",
      contents: "untrusted source text",
      config: expect.objectContaining({
        responseMimeType: "application/json",
        responseJsonSchema: schema,
        maxOutputTokens: 100,
      }),
    }));
  });

  it("uses the health-check Gemini 3.5 Flash-Lite configuration", async () => {
    generateContent.mockResolvedValueOnce({ text: '{"ok":true}' });
    const callModel = createGeminiModelCaller({
      systemInstruction: "Return JSON only.",
      stage: "extraction",
      schema: { type: "object", properties: { ok: { type: "boolean" } } },
      maxOutputTokens: 2_000,
      timeoutMs: 20_000,
      model: "gemini-3.5-flash-lite",
    });

    await callModel("small input", new AbortController().signal);

    expect(generateContent).toHaveBeenCalledWith(expect.objectContaining({
      model: "gemini-3.5-flash-lite",
      config: expect.objectContaining({
        responseMimeType: "application/json",
        responseJsonSchema: expect.any(Object),
        thinkingConfig: { thinkingLevel: "low" },
        maxOutputTokens: 2_000,
        abortSignal: expect.any(AbortSignal),
      }),
    }));
  });

  it("does not send low-thinking settings to other configured models", async () => {
    generateContent.mockResolvedValueOnce({ text: "{}" });
    const callModel = createGeminiModelCaller({
      systemInstruction: "Return JSON only.",
      stage: "synthesis",
      schema: { type: "object" },
      maxOutputTokens: 2_500,
      timeoutMs: 20_000,
      model: "gemini-2.5-flash",
    });

    await callModel("small input", new AbortController().signal);

    const request = generateContent.mock.calls.at(-1)?.[0] as { config: Record<string, unknown> };
    expect(request.config).not.toHaveProperty("thinkingConfig");
  });

  it("surfaces quota errors without retry classification", async () => {
    generateContent.mockRejectedValueOnce(Object.assign(new Error("quota exceeded"), { status: 429 }));
    const callModel = createGeminiModelCaller({
      systemInstruction: "Synthesize themes.",
      stage: "synthesis",
      schema: { type: "object" },
      maxOutputTokens: 100,
      timeoutMs: 5000,
    });

    await expect(callModel("validated observations", new AbortController().signal))
      .rejects.toMatchObject<Partial<GeminiProviderError>>({
        code: "GEMINI_QUOTA",
        status: 429,
      });
    expect(generateContent).toHaveBeenCalledTimes(1);
  });

  it("retries a transient 408 and succeeds on the next attempt", async () => {
    const callModel = vi.fn()
      .mockRejectedValueOnce(new GeminiProviderError("timed out", "GEMINI_TIMEOUT", 408))
      .mockResolvedValueOnce("{}");

    await expect(callGeminiWithRetry(callModel, "input", {
      timeoutMs: 1000,
      maxRetries: 2,
      baseDelayMs: 0,
      maxDelayMs: 0,
    })).resolves.toBe("{}");
    expect(callModel).toHaveBeenCalledTimes(2);
  });

  it("retries 503 responses only up to the configured attempt limit", async () => {
    const unavailable = new GeminiProviderError("busy", "GEMINI_UNAVAILABLE", 503);
    const callModel = vi.fn().mockRejectedValue(unavailable);

    await expect(callGeminiWithRetry(callModel, "input", {
      timeoutMs: 1000,
      maxRetries: 2,
      baseDelayMs: 0,
      maxDelayMs: 0,
    })).rejects.toBe(unavailable);
    expect(callModel).toHaveBeenCalledTimes(3);
  });

  it("stops before calling Gemini when the request is cancelled", async () => {
    const controller = new AbortController();
    controller.abort();
    const callModel = vi.fn();

    await expect(callGeminiWithRetry(callModel, "input", {
      timeoutMs: 1000,
      maxRetries: 2,
      signal: controller.signal,
      baseDelayMs: 0,
      maxDelayMs: 0,
    })).rejects.toMatchObject({ name: "AbortError" });
    expect(callModel).not.toHaveBeenCalled();
  });
});
