import { timingSafeEqual } from "node:crypto";
import { runResearch, type Stage } from "@/lib/research/engine";
import { ProviderError, readSettings } from "@/lib/research/openrouter";
import { createRateLimiter } from "@/lib/research/rate-limit";
import { parseResearchInput, researchRequestSchema } from "@/lib/research/schemas";

export const runtime = "nodejs";
export const maxDuration = 180;

const MAX_BODY_BYTES = 8_000;

const limiter = createRateLimiter({
  perKey: Number(process.env.HORIZON_RATE_LIMIT_PER_IP) || 6,
  windowMs: 10 * 60 * 1000,
  dailyTotal: Number(process.env.HORIZON_DAILY_LIMIT) || 40,
});

export type StreamEvent =
  | { event: "stage"; stage: Stage; detail?: Record<string, unknown> }
  | { event: "result"; brief: unknown; meta: unknown }
  | { event: "error"; code: string; message: string; retryable: boolean };

function json(status: number, body: Record<string, unknown>, headers: Record<string, string> = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function accessCodeMatches(provided: string | null, expected: string) {
  const a = Buffer.from(provided ?? "");
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) {
    return json(413, { code: "too_large", message: "That request is too long. Shorten your inputs." });
  }
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return json(400, { code: "bad_request", message: "The request could not be read." });
  }

  const parsed = researchRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json(400, { code: "bad_request", message: "Choose a supported research type and fill in the required fields." });
  }
  const { type, preferences } = parsed.data;
  const input = parseResearchInput(type, parsed.data.input);
  if (!input.ok) {
    return json(400, { code: "invalid_input", message: "Some fields need attention.", fieldErrors: input.errors });
  }

  let settings;
  try {
    settings = readSettings();
  } catch (error) {
    const e = error as ProviderError;
    return json(503, { code: e.code, message: e.message });
  }

  const accessCode = process.env.HORIZON_ACCESS_CODE?.trim();
  if (accessCode && !accessCodeMatches(request.headers.get("x-horizon-access"), accessCode)) {
    return json(401, { code: "access_code", message: "Enter the demo access code to run live research." });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const limit = limiter.check(ip);
  if (!limit.ok) {
    return json(429, { code: "rate_limited", message: limit.reason }, { "Retry-After": String(limit.retryAfterSeconds) });
  }

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: StreamEvent) => {
        try {
          controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
        } catch {
          /* client went away */
        }
      };
      try {
        const { brief, meta } = await runResearch(type, input.input, preferences, {
          settings,
          signal: request.signal,
          onStage: (stage, detail) => send({ event: "stage", stage, detail }),
        });
        console.info("[research] ok", { type, model: meta.model, sources: meta.sourceCount, repaired: meta.repaired, ms: meta.latencyMs, cost: meta.costUsd });
        send({ event: "result", brief, meta });
      } catch (error) {
        const e =
          error instanceof ProviderError
            ? error
            : new ProviderError("provider", "Something went wrong while preparing the brief.");
        console.warn("[research] failed", { type, code: e.code });
        send({ event: "error", code: e.code, message: e.message, retryable: e.retryable });
      } finally {
        try {
          controller.close();
        } catch {
          /* already closed */
        }
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
