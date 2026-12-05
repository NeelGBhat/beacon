/**
 * Best-effort, per-instance request limits. This is not durable or global: serverless
 * instances each keep their own counters. The OpenRouter key's spending cap is the hard limit.
 */
export type RateLimiter = {
  check: (key: string, now?: number) => { ok: true } | { ok: false; retryAfterSeconds: number; reason: string };
};

export function createRateLimiter(options: {
  perKey: number;
  windowMs: number;
  dailyTotal: number;
}): RateLimiter {
  const hits = new Map<string, number[]>();
  let day = "";
  let dayCount = 0;

  return {
    check(key, now = Date.now()) {
      const today = new Date(now).toISOString().slice(0, 10);
      if (today !== day) {
        day = today;
        dayCount = 0;
      }
      if (dayCount >= options.dailyTotal) {
        return { ok: false, retryAfterSeconds: 3600, reason: "This demo has reached its daily research limit. Sample briefs are still available." };
      }
      const recent = (hits.get(key) ?? []).filter((time) => now - time < options.windowMs);
      if (recent.length >= options.perKey) {
        const retryAfterSeconds = Math.ceil((options.windowMs - (now - recent[0])) / 1000);
        return { ok: false, retryAfterSeconds, reason: `You have reached the research limit. Try again in ${Math.ceil(retryAfterSeconds / 60)} minutes.` };
      }
      recent.push(now);
      hits.set(key, recent);
      dayCount += 1;
      if (hits.size > 5000) hits.clear();
      return { ok: true };
    },
  };
}
