import { modelOutputSchema, type ModelOutput, type Point } from "./schemas";
import { RESEARCH_CONFIG, type ResearchType } from "./types";

export const NOT_VERIFIED = "Not verified";
export const MAX_BRIEF_CHARACTERS = 24000;

export type ValidationResult =
  | { ok: true; output: ModelOutput }
  | { ok: false; errors: string[] };

/**
 * Checks a model response against the research type and the retrieved evidence set.
 * Hard failures (missing sections, invented source IDs, unsourced facts) are returned as
 * errors so the engine can run one repair attempt. Safe cosmetic fixes are applied in place.
 */
export function validateModelOutput(
  raw: unknown,
  type: ResearchType,
  sourceIds: readonly string[],
): ValidationResult {
  const parsed = modelOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues
        .slice(0, 8)
        .map((issue) => `${issue.path.join(".") || "root"}: ${issue.message}`),
    };
  }

  const config = RESEARCH_CONFIG[type];
  const known = new Set(sourceIds);
  const errors: string[] = [];
  const output = normalizeText(structuredClone(parsed.data));

  const checkIds = (ids: string[], where: string) => {
    for (const id of ids) {
      if (!known.has(id)) errors.push(`${where} cites ${id}, which is not in the evidence set.`);
    }
  };
  const checkPoint = (point: Point, where: string) => {
    checkIds(point.sourceIds, where);
    if (point.kind === "fact" && point.sourceIds.length === 0) {
      errors.push(`${where} is marked as fact but cites no source. Cite a source or mark it as analysis.`);
    }
  };

  output.keyFindings.forEach((point, index) => checkPoint(point, `keyFindings[${index}]`));

  const byId = new Map(output.sections.map((section) => [section.id, section]));
  for (const required of config.sections) {
    if (!byId.has(required.id)) errors.push(`Missing required section "${required.id}" (${required.heading}).`);
  }
  output.sections.forEach((section) =>
    section.points.forEach((point, index) => checkPoint(point, `sections.${section.id}[${index}]`)),
  );
  // Keep only configured sections, in configured order, with canonical headings.
  output.sections = config.sections
    .map(({ id, heading }) => {
      const section = byId.get(id);
      return section ? { ...section, heading } : null;
    })
    .filter((section): section is NonNullable<typeof section> => section !== null);

  if (config.figures) {
    output.figures.forEach((figure, index) => checkIds(figure.sourceIds, `figures[${index}]`));
  } else {
    output.figures = [];
  }

  if (config.comparison === "none") {
    output.comparison = { columns: [], rows: [] };
  } else {
    const { columns, rows } = output.comparison;
    if (config.comparison === "required" && (columns.length < 2 || rows.length < 3)) {
      errors.push("The comparison matrix needs at least two products and three criteria.");
    }
    rows.forEach((row, rowIndex) => {
      if (row.cells.length !== columns.length) {
        errors.push(`Comparison row ${rowIndex + 1} ("${row.criterion}") has ${row.cells.length} cells for ${columns.length} columns.`);
      }
      row.cells.forEach((cell, cellIndex) => {
        checkIds(cell.sourceIds, `comparison row ${rowIndex + 1} cell ${cellIndex + 1}`);
        // An unsourced cell cannot be presented as a finding.
        if (cell.sourceIds.length === 0 && !isNotVerified(cell.value)) {
          cell.value = NOT_VERIFIED;
        }
      });
    });
  }

  if (config.opportunities) {
    if (output.opportunities.length < 2) errors.push("Provide at least two opportunities.");
    output.opportunities.forEach((item, index) => checkIds(item.sourceIds, `opportunities[${index}]`));
  } else {
    output.opportunities = [];
  }

  output.takeaways.forEach((item, index) => checkIds(item.sourceIds, `takeaways[${index}]`));

  if (JSON.stringify(output).length > MAX_BRIEF_CHARACTERS) {
    errors.push("The brief is too long. Shorten sections to stay within a two-page executive brief.");
  }

  return errors.length ? { ok: false, errors: dedupe(errors).slice(0, 12) } : { ok: true, output };
}

function isNotVerified(value: string) {
  return /^not verified\.?$/i.test(value.trim());
}

function dedupe(values: string[]) {
  return Array.from(new Set(values));
}

/** Removes em dashes and markdown artefacts from every string in the output. */
function normalizeText<T>(value: T): T {
  if (typeof value === "string") {
    return value
      .replace(/\s*—\s*/g, ", ")
      .replace(/\*\*(.+?)\*\*/g, "$1")
      .replace(/\[(S\d+)\]/g, "")
      .replace(/\s{2,}/g, " ")
      .trim() as T;
  }
  if (Array.isArray(value)) return value.map((item) => normalizeText(item)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, key === "sourceIds" ? item : normalizeText(item)]),
    ) as T;
  }
  return value;
}
