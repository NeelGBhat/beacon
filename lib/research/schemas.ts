import { z } from "zod";
import { EMPHASIS_OPTIONS, RESEARCH_CONFIG, RESEARCH_TYPES, type ResearchType } from "./types";

export const MAX_FIELD_LENGTH = 160;
export const MAX_LIST_ITEMS = 5;

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

const text = (max = MAX_FIELD_LENGTH) =>
  z
    .string()
    .max(max * 2, "That entry is too long.")
    .transform((value) => value.replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, `Keep this under ${max} characters.`));

const optionalText = text().optional().default("");

// Missing and blank values both get the same plain message.
const requiredText = (label: string) =>
  z.string().optional().default("").pipe(text()).pipe(z.string().min(2, `Enter ${label}.`));

const list = text(300).transform((value) =>
  value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
).pipe(z.array(z.string().max(80)).max(MAX_LIST_ITEMS, `List up to ${MAX_LIST_ITEMS} items.`));

const optionalList = list.optional().transform((value) => value ?? []);

const emphasis = z.enum(EMPHASIS_OPTIONS).optional().default("Balanced");

export const inputSchemas = {
  industry: z.object({
    market: requiredText("an industry or market"),
    geography: optionalText,
    customer: optionalText,
    horizon: optionalText,
    emphasis,
  }),
  product: z.object({
    company: requiredText("a company"),
    product: requiredText("a product"),
    audience: optionalText,
    emphasis,
  }),
  company: z.object({
    company: requiredText("a company"),
    geography: optionalText,
    area: optionalText,
    emphasis,
  }),
  feature: z.object({
    feature: requiredText("a feature or capability"),
    products: optionalList,
    criteria: optionalList,
    segment: optionalText,
  }),
  differentiation: z.object({
    subject: requiredText("a company or product"),
    competitors: optionalList,
    dimensions: optionalList,
    segment: optionalText,
  }),
  opportunity: z.object({
    area: requiredText("a market, problem or opportunity"),
    users: optionalText,
    geography: optionalText,
    context: optionalText,
    emphasis,
  }),
} satisfies Record<ResearchType, z.ZodType>;

export type ResearchInputs = { [K in ResearchType]: z.output<(typeof inputSchemas)[K]> };
export type ResearchInput = ResearchInputs[ResearchType];

export const PREFERENCE_KEYS = [
  "comparative",
  "customerEvidence",
  "practical",
  "shorterSummaries",
  "risks",
] as const;
export type PreferenceKey = (typeof PREFERENCE_KEYS)[number];

export const researchRequestSchema = z.object({
  type: z.enum(RESEARCH_TYPES),
  input: z.record(z.string(), z.string().max(400)),
  preferences: z.array(z.enum(PREFERENCE_KEYS)).max(PREFERENCE_KEYS.length).optional().default([]),
});

export type ResearchRequest = z.infer<typeof researchRequestSchema>;

export type FieldErrors = Record<string, string>;

export function parseResearchInput(
  type: ResearchType,
  raw: Record<string, string | undefined>,
): { ok: true; input: ResearchInput } | { ok: false; errors: FieldErrors } {
  const cleaned: Record<string, string> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === "string" && value.trim()) cleaned[key] = value;
  }
  const result = inputSchemas[type].safeParse(cleaned);
  if (result.success) return { ok: true, input: result.data as ResearchInput };
  const errors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const field = String(issue.path[0] ?? "form");
    if (!errors[field]) {
      errors[field] =
        issue.code === "invalid_type" && field !== "form"
          ? `Check ${RESEARCH_CONFIG[type].fields.find((f) => f.name === field)?.label.toLowerCase() ?? field}.`
          : issue.message;
    }
  }
  return { ok: false, errors };
}

/* ------------------------------------------------------------------ */
/* Output                                                              */
/* ------------------------------------------------------------------ */

export const CLAIM_KINDS = ["fact", "analysis", "hypothesis"] as const;

export const pointSchema = z.object({
  text: z.string().min(1).max(900),
  sourceIds: z.array(z.string()).max(6),
  kind: z.enum(CLAIM_KINDS),
});

export const sectionSchema = z.object({
  id: z.string(),
  heading: z.string().min(1).max(120),
  // Presentation hint only, so an unexpected value falls back to prose instead of failing the brief.
  format: z.enum(["prose", "list"]).catch("prose"),
  points: z.array(pointSchema).min(1).max(8),
});

export const figureSchema = z.object({
  label: z.string().min(1).max(160),
  value: z.string().min(1).max(60),
  unit: z.string().min(1).max(60),
  scope: z.string().min(1).max(160),
  sourceIds: z.array(z.string()).min(1).max(4),
});

export const cellSchema = z.object({
  value: z.string().min(1).max(300),
  sourceIds: z.array(z.string()).max(4),
});

export const comparisonSchema = z.object({
  columns: z.array(z.string().min(1).max(80)).max(6),
  rows: z
    .array(
      z.object({
        criterion: z.string().min(1).max(80),
        cells: z.array(cellSchema),
      }),
    )
    .max(10),
});

export const opportunitySchema = z.object({
  title: z.string().min(1).max(140),
  who: z.string().min(1).max(400),
  problem: z.string().min(1).max(500),
  whyInsufficient: z.string().min(1).max(500),
  evidence: z.string().min(1).max(600),
  sourceIds: z.array(z.string()).max(6),
  unknowns: z.string().min(1).max(400),
  nextStep: z.string().min(1).max(400),
});

export const takeawaySchema = z.object({
  action: z.string().min(1).max(300),
  rationale: z.string().min(1).max(600),
  sourceIds: z.array(z.string()).max(6),
  priority: z.enum(["high", "medium", "low"]),
});

/** What the model returns. Every field is required so the JSON schema can run in strict mode. */
export const modelOutputSchema = z.object({
  title: z.string().min(1).max(140),
  summary: z.string().min(1).max(1400),
  keyFindings: z.array(pointSchema).min(2).max(6),
  sections: z.array(sectionSchema).min(1).max(10),
  figures: z.array(figureSchema).max(6),
  comparison: comparisonSchema,
  opportunities: z.array(opportunitySchema).max(5),
  takeaways: z.array(takeawaySchema).min(1).max(6),
  limitations: z.array(z.string().min(1).max(400)).min(1).max(6),
});

export type ModelOutput = z.infer<typeof modelOutputSchema>;
export type Point = z.infer<typeof pointSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type Figure = z.infer<typeof figureSchema>;
export type Comparison = z.infer<typeof comparisonSchema>;
export type Opportunity = z.infer<typeof opportunitySchema>;
export type Takeaway = z.infer<typeof takeawaySchema>;

export const sourceSchema = z.object({
  id: z.string().regex(/^S\d{1,2}$/),
  title: z.string().min(1).max(300),
  url: z.url(),
  publisher: z.string().min(1).max(120),
  publishedDate: z.string().max(40).optional(),
  retrievedAt: z.string(),
  excerpt: z.string().max(1200),
  /** search-snippet: text returned by the search provider. curated: excerpt checked by a person for a sample. */
  excerptKind: z.enum(["search-snippet", "curated"]),
});

export type Source = z.infer<typeof sourceSchema>;

export const briefSchema = modelOutputSchema.extend({
  id: z.string().min(1),
  type: z.enum(RESEARCH_TYPES),
  createdAt: z.string(),
  scope: z.record(z.string(), z.string()),
  sources: z.array(sourceSchema).max(30),
  mode: z.enum(["live", "sample"]),
  model: z.string().optional(),
});

export type Brief = z.infer<typeof briefSchema>;
