import { briefSchema, type Brief, type FieldErrors, type PreferenceKey } from "./schemas";
import type { ResearchType } from "./types";

export type ClientStage = "scope" | "retrieving" | "synthesizing" | "checking" | "repairing";

export class ResearchClientError extends Error {
  constructor(
    public code: string,
    message: string,
    public retryable = true,
    public fieldErrors?: FieldErrors,
  ) {
    super(message);
  }
}

export type ResearchMetaClient = { model: string; sourceCount: number; repaired: boolean; latencyMs: number; costUsd?: number };

/** Calls the research API and reads its newline-delimited JSON progress stream. */
export async function requestResearch(
  body: { type: ResearchType; input: Record<string, string>; preferences: PreferenceKey[] },
  options: { signal?: AbortSignal; accessCode?: string; onStage?: (stage: ClientStage, detail?: Record<string, unknown>) => void },
): Promise<{ brief: Brief; meta: ResearchMetaClient }> {
  let response: Response;
  try {
    response = await fetch("/api/research", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(options.accessCode ? { "x-horizon-access": options.accessCode } : {}),
      },
      body: JSON.stringify(body),
      signal: options.signal,
    });
  } catch (error) {
    if (options.signal?.aborted) throw new ResearchClientError("cancelled", "Research cancelled.", true);
    void error;
    throw new ResearchClientError("network", "Horizon could not reach the server. Check your connection and try again.");
  }

  if (!response.ok || !response.body) {
    let payload: { code?: string; message?: string; fieldErrors?: FieldErrors } = {};
    try {
      payload = await response.json();
    } catch {
      /* not JSON */
    }
    throw new ResearchClientError(
      payload.code ?? "server",
      payload.message ?? "The server could not start this research. Try again.",
      response.status !== 400 && response.status !== 503,
      payload.fieldErrors,
    );
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (value) buffer += decoder.decode(value, { stream: true });
      let newline = buffer.indexOf("\n");
      while (newline >= 0) {
        const line = buffer.slice(0, newline).trim();
        buffer = buffer.slice(newline + 1);
        newline = buffer.indexOf("\n");
        if (!line) continue;
        const event = JSON.parse(line) as
          | { event: "stage"; stage: ClientStage; detail?: Record<string, unknown> }
          | { event: "result"; brief: unknown; meta: ResearchMetaClient }
          | { event: "error"; code: string; message: string; retryable: boolean };
        if (event.event === "stage") options.onStage?.(event.stage, event.detail);
        if (event.event === "error") throw new ResearchClientError(event.code, event.message, event.retryable);
        if (event.event === "result") {
          const parsed = briefSchema.safeParse(event.brief);
          if (!parsed.success) throw new ResearchClientError("invalid_response", "The brief arrived incomplete. Try again.");
          return { brief: parsed.data, meta: event.meta };
        }
      }
      if (done) break;
    }
  } catch (error) {
    if (error instanceof ResearchClientError) throw error;
    if (options.signal?.aborted) throw new ResearchClientError("cancelled", "Research cancelled.", true);
    throw new ResearchClientError("network", "The connection closed before the brief was ready. Try again.");
  }
  throw new ResearchClientError("network", "The connection closed before the brief was ready. Try again.");
}
