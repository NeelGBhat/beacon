import { z } from "zod";
import { briefSchema, PREFERENCE_KEYS, type Brief, type PreferenceKey } from "@/lib/research/schemas";
import { RESEARCH_TYPES, type ResearchType } from "@/lib/research/types";

/** Versioned browser-local storage. Everything here belongs to the current browser only. */
export const STORAGE_VERSION = 1;
export const KEYS = {
  library: "horizon:library",
  feedback: "horizon:feedback",
  preferences: "horizon:preferences",
  schedules: "horizon:schedules",
} as const;
export const MAX_SAVED_BRIEFS = 40;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function getStorage(): StorageLike | null {
  try {
    if (typeof window === "undefined") return null;
    const storage = window.localStorage;
    const probe = "horizon:probe";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

function envelope<T extends z.ZodType>(data: T) {
  return z.object({ version: z.literal(STORAGE_VERSION), data });
}

function read<T extends z.ZodType>(storage: StorageLike | null, key: string, schema: T, fallback: z.output<T>): z.output<T> {
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(key);
    if (!raw) return fallback;
    const parsed = envelope(schema).safeParse(JSON.parse(raw));
    return parsed.success ? ((parsed.data as { data: unknown }).data as z.output<T>) : fallback;
  } catch {
    return fallback;
  }
}

function write(storage: StorageLike | null, key: string, data: unknown): boolean {
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify({ version: STORAGE_VERSION, data }));
    notify();
    return true;
  } catch {
    return false;
  }
}

/* Subscription so components re-read after changes in this tab or others. */
const listeners = new Set<() => void>();
function notify() {
  listeners.forEach((listener) => listener());
}
export function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key?.startsWith("horizon:")) listener();
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

/* ------------------------------ Library ------------------------------ */

// Individual malformed briefs are dropped instead of discarding the whole library.
const librarySchema = z.array(z.unknown()).transform((items) =>
  items.flatMap((item) => {
    const parsed = briefSchema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  }),
);

export function listBriefs(storage = getStorage()): Brief[] {
  return read(storage, KEYS.library, librarySchema, []);
}

export function getBrief(id: string, storage = getStorage()): Brief | undefined {
  return listBriefs(storage).find((brief) => brief.id === id);
}

export function saveBrief(brief: Brief, storage = getStorage()): boolean {
  const others = listBriefs(storage).filter((item) => item.id !== brief.id);
  return write(storage, KEYS.library, [brief, ...others].slice(0, MAX_SAVED_BRIEFS));
}

export function deleteBrief(id: string, storage = getStorage()): boolean {
  return write(storage, KEYS.library, listBriefs(storage).filter((brief) => brief.id !== id));
}

/* ------------------------- Feedback and preferences ------------------------- */

export const FEEDBACK_RATINGS = ["helpful", "not-helpful", "more", "less"] as const;
export type FeedbackRating = (typeof FEEDBACK_RATINGS)[number];

const feedbackSchema = z.object({
  briefId: z.string(),
  type: z.enum(RESEARCH_TYPES),
  target: z.string(),
  rating: z.enum(FEEDBACK_RATINGS),
  note: z.string().max(500).optional(),
  createdAt: z.string(),
});
export type Feedback = z.infer<typeof feedbackSchema>;

const preferenceStateSchema = z.object({
  enabled: z.array(z.enum(PREFERENCE_KEYS)),
  /** How many feedback events suggested each preference. */
  signals: z.partialRecord(z.enum(PREFERENCE_KEYS), z.number()),
});
export type PreferenceState = z.infer<typeof preferenceStateSchema>;
const EMPTY_PREFS: PreferenceState = { enabled: [], signals: {} };

export const PREFERENCE_LABELS: Record<PreferenceKey, string> = {
  comparative: "More comparative analysis",
  customerEvidence: "More customer evidence",
  practical: "More practical recommendations",
  shorterSummaries: "Shorter summaries",
  risks: "Greater emphasis on risks",
};

const COMPARATIVE = /competition|positioning|differences|alternatives|comparison|strengths|differentiators|players|position|solutions/;
const CUSTOMER = /feedback|customers|perception|experience|unmet|segments|problem|use-cases/;
const RISK = /risk|tradeoffs|challenges|weaknesses|limitations/;
const PRACTICAL = /takeaways|opportunities|implications/;

/**
 * Maps a feedback event to the one supported preference it suggests, if any.
 * "More like this" on a section asks for more of that kind of content; "Less detail"
 * or "Not helpful" on the summary or a section asks for shorter output.
 */
export function preferenceFromFeedback(target: string, rating: FeedbackRating): PreferenceKey | null {
  if (rating === "less") return "shorterSummaries";
  if (rating === "not-helpful") return target === "summary" ? "shorterSummaries" : null;
  if (rating !== "more") return null;
  if (RISK.test(target)) return "risks";
  if (COMPARATIVE.test(target)) return "comparative";
  if (CUSTOMER.test(target)) return "customerEvidence";
  if (PRACTICAL.test(target)) return "practical";
  return null;
}

export function listFeedback(storage = getStorage()): Feedback[] {
  return read(storage, KEYS.feedback, z.array(feedbackSchema), []);
}

export function getPreferences(storage = getStorage()): PreferenceState {
  return read(storage, KEYS.preferences, preferenceStateSchema, EMPTY_PREFS);
}

export function setPreference(key: PreferenceKey, on: boolean, storage = getStorage()) {
  const state = getPreferences(storage);
  const enabled = on ? Array.from(new Set([...state.enabled, key])) : state.enabled.filter((k) => k !== key);
  write(storage, KEYS.preferences, { ...state, enabled });
}

export function resetPreferences(storage = getStorage()) {
  write(storage, KEYS.preferences, EMPTY_PREFS);
  write(storage, KEYS.feedback, []);
}

/** Records feedback and returns the preference it turned on, if any. */
export function recordFeedback(entry: Feedback, storage = getStorage()): PreferenceKey | null {
  const all = [entry, ...listFeedback(storage)].slice(0, 200);
  write(storage, KEYS.feedback, all);
  const key = preferenceFromFeedback(entry.target, entry.rating);
  if (!key) return null;
  const state = getPreferences(storage);
  write(storage, KEYS.preferences, {
    enabled: Array.from(new Set([...state.enabled, key])),
    signals: { ...state.signals, [key]: (state.signals[key] ?? 0) + 1 },
  });
  return key;
}

/* ------------------------------ Schedules ------------------------------ */

export const FREQUENCIES = { weekly: 7, biweekly: 14, monthly: 30 } as const;
export type Frequency = keyof typeof FREQUENCIES;
export const FREQUENCY_LABELS: Record<Frequency, string> = {
  weekly: "Every week",
  biweekly: "Every two weeks",
  monthly: "Every month",
};

const scheduleSchema = z.object({
  id: z.string(),
  type: z.enum(RESEARCH_TYPES),
  name: z.string().max(160),
  input: z.record(z.string(), z.string().max(400)),
  frequency: z.enum(Object.keys(FREQUENCIES) as [Frequency, ...Frequency[]]),
  createdAt: z.string(),
  lastRunAt: z.string().optional(),
});
export type Schedule = z.infer<typeof scheduleSchema>;

const DAY = 24 * 60 * 60 * 1000;

export function nextDueDate(schedule: Pick<Schedule, "frequency" | "createdAt" | "lastRunAt">): Date {
  const base = new Date(schedule.lastRunAt ?? schedule.createdAt).getTime();
  // A new schedule is due one interval after creation; after a run, one interval after that run.
  return new Date(base + FREQUENCIES[schedule.frequency] * DAY);
}

export function isDue(schedule: Schedule, now = new Date()): boolean {
  return nextDueDate(schedule).getTime() <= now.getTime();
}

export function listSchedules(storage = getStorage()): Schedule[] {
  return read(storage, KEYS.schedules, z.array(scheduleSchema), []);
}

export function saveSchedule(schedule: Schedule, storage = getStorage()): boolean {
  const others = listSchedules(storage).filter((item) => item.id !== schedule.id);
  return write(storage, KEYS.schedules, [schedule, ...others].slice(0, 50));
}

export function deleteSchedule(id: string, storage = getStorage()): boolean {
  return write(storage, KEYS.schedules, listSchedules(storage).filter((item) => item.id !== id));
}

export function markScheduleRun(id: string, at = new Date(), storage = getStorage()) {
  const schedule = listSchedules(storage).find((item) => item.id === id);
  if (schedule) saveSchedule({ ...schedule, lastRunAt: at.toISOString() }, storage);
}

export function isResearchTypeKey(value: string): value is ResearchType {
  return (RESEARCH_TYPES as readonly string[]).includes(value);
}
