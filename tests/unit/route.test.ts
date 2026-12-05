import { afterEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/research/route";
import { ANNOTATIONS, chatResponse, industryOutput } from "./fixtures";

const post = (body: unknown, headers: Record<string, string> = {}) =>
  POST(new Request("http://localhost/api/research", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body), headers: { "x-forwarded-for": `1.2.3.${Math.random()}`, ...headers } }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/research", () => {
  it("rejects oversized bodies", async () => {
    const res = await post("x".repeat(9000));
    expect(res.status).toBe(413);
  });

  it("rejects unsupported research types", async () => {
    const res = await post({ type: "poetry", input: {} });
    expect(res.status).toBe(400);
  });

  it("returns field errors for invalid input", async () => {
    const res = await post({ type: "industry", input: {} });
    expect(res.status).toBe(400);
    expect((await res.json()).fieldErrors.market).toBeTruthy();
  });

  it("explains when live research is not configured", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    const res = await post({ type: "industry", input: { market: "EVs" } });
    expect(res.status).toBe(503);
    expect((await res.json()).code).toBe("missing_key");
  });

  it("requires the access code when one is configured", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "k");
    vi.stubEnv("HORIZON_ACCESS_CODE", "secret");
    expect((await post({ type: "industry", input: { market: "EVs" } })).status).toBe(401);
  });

  it("streams stages and a validated brief", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "k");
    vi.stubEnv("HORIZON_ACCESS_CODE", "");
    const responses = [chatResponse("r", ANNOTATIONS), chatResponse("r", ANNOTATIONS), chatResponse(JSON.stringify(industryOutput()))];
    vi.stubGlobal("fetch", vi.fn(async () => responses.shift()));
    const res = await post({ type: "industry", input: { market: "EVs" }, preferences: ["risks"] });
    expect(res.headers.get("content-type")).toMatch(/ndjson/);
    const events = (await res.text()).trim().split("\n").map((l) => JSON.parse(l));
    expect(events.map((e) => e.event === "stage" ? e.stage : e.event)).toEqual(["scope", "retrieving", "synthesizing", "checking", "result"]);
    expect(events.at(-1).brief.sources).toHaveLength(2);
  });

  it("rate limits repeated requests from one address", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    // Configuration errors are returned before the limiter, so use the limiter directly.
    const { createRateLimiter } = await import("@/lib/research/rate-limit");
    const limiter = createRateLimiter({ perKey: 2, windowMs: 60_000, dailyTotal: 100 });
    expect(limiter.check("a", 0).ok).toBe(true);
    expect(limiter.check("a", 1).ok).toBe(true);
    expect(limiter.check("a", 2).ok).toBe(false);
    expect(limiter.check("b", 3).ok).toBe(true);
    expect(limiter.check("a", 60_001).ok).toBe(true);
    const daily = createRateLimiter({ perKey: 10, windowMs: 1000, dailyTotal: 1 });
    expect(daily.check("x", 0).ok).toBe(true);
    expect(daily.check("y", 1).ok).toBe(false);
  });
});
