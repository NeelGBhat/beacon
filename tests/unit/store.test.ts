import { beforeEach, describe, expect, it } from "vitest";
import {
  deleteBrief, getPreferences, isDue, KEYS, listBriefs, listSchedules, markScheduleRun, nextDueDate,
  preferenceFromFeedback, recordFeedback, resetPreferences, saveBrief, saveSchedule, type StorageLike,
} from "@/lib/persistence/store";
import { SAMPLE_BRIEFS } from "@/lib/samples";

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(key: string) { return this.data.get(key) ?? null; }
  setItem(key: string, value: string) { this.data.set(key, value); }
  removeItem(key: string) { this.data.delete(key); }
}

let storage: MemoryStorage;
beforeEach(() => { storage = new MemoryStorage(); });

describe("library", () => {
  it("saves, lists, replaces and deletes briefs", () => {
    const brief = { ...SAMPLE_BRIEFS.industry, id: "b1", mode: "live" as const };
    expect(saveBrief(brief, storage)).toBe(true);
    saveBrief({ ...brief, title: "Updated" }, storage);
    expect(listBriefs(storage)).toHaveLength(1);
    expect(listBriefs(storage)[0].title).toBe("Updated");
    deleteBrief("b1", storage);
    expect(listBriefs(storage)).toEqual([]);
  });

  it("survives malformed or outdated storage", () => {
    storage.setItem(KEYS.library, "{not json");
    expect(listBriefs(storage)).toEqual([]);
    storage.setItem(KEYS.library, JSON.stringify({ version: 0, data: [] }));
    expect(listBriefs(storage)).toEqual([]);
    storage.setItem(KEYS.library, JSON.stringify({ version: 1, data: [{ broken: true }, SAMPLE_BRIEFS.company] }));
    expect(listBriefs(storage).map((b) => b.id)).toEqual([SAMPLE_BRIEFS.company.id]);
  });

  it("returns empty results when storage is unavailable", () => {
    expect(listBriefs(null)).toEqual([]);
    expect(saveBrief(SAMPLE_BRIEFS.company, null)).toBe(false);
  });
});

describe("feedback preferences", () => {
  it("maps feedback to supported preferences", () => {
    expect(preferenceFromFeedback("competition", "more")).toBe("comparative");
    expect(preferenceFromFeedback("feedback", "more")).toBe("customerEvidence");
    expect(preferenceFromFeedback("risks", "more")).toBe("risks");
    expect(preferenceFromFeedback("takeaways", "more")).toBe("practical");
    expect(preferenceFromFeedback("players", "less")).toBe("shorterSummaries");
    expect(preferenceFromFeedback("summary", "not-helpful")).toBe("shorterSummaries");
    expect(preferenceFromFeedback("brief", "helpful")).toBeNull();
  });

  it("persists feedback, turns on the preference and resets", () => {
    const entry = { briefId: "b", type: "industry" as const, target: "competition", rating: "more" as const, createdAt: new Date().toISOString() };
    expect(recordFeedback(entry, storage)).toBe("comparative");
    recordFeedback(entry, storage);
    const prefs = getPreferences(storage);
    expect(prefs.enabled).toEqual(["comparative"]);
    expect(prefs.signals.comparative).toBe(2);
    resetPreferences(storage);
    expect(getPreferences(storage).enabled).toEqual([]);
  });
});

describe("schedules", () => {
  const base = { id: "s1", type: "company" as const, name: "Airbnb", input: { company: "Airbnb" }, frequency: "weekly" as const, createdAt: "2026-01-01T00:00:00.000Z" };

  it("calculates the next due date from creation or the last run", () => {
    expect(nextDueDate(base).toISOString()).toBe("2026-01-08T00:00:00.000Z");
    expect(nextDueDate({ ...base, frequency: "monthly" }).toISOString()).toBe("2026-01-31T00:00:00.000Z");
    expect(nextDueDate({ ...base, lastRunAt: "2026-02-01T00:00:00.000Z" }).toISOString()).toBe("2026-02-08T00:00:00.000Z");
  });

  it("detects due schedules and records runs", () => {
    saveSchedule(base, storage);
    expect(isDue(listSchedules(storage)[0], new Date("2026-01-09"))).toBe(true);
    markScheduleRun("s1", new Date("2026-01-09T00:00:00.000Z"), storage);
    expect(isDue(listSchedules(storage)[0], new Date("2026-01-10"))).toBe(false);
  });
});
