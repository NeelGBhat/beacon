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
  /** Source excerpts by ID. When given, numbers in key findings and figures must appear in a cited excerpt. */
  excerpts?: Readonly<Record<string, string>>,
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

  const checkNumbers = (text: string, ids: string[], where: string) => {
    if (!excerpts || ids.length === 0) return;
    const evidence = ids.map((id) => excerpts[id] ?? "").join(" ").replace(/,(?=\d{3})/g, "");
    for (const number of significantNumbers(text)) {
      if (!evidence.includes(number)) {
        errors.push(`${where} states "${number}", which does not appear in the cited source excerpts. Use the excerpt's exact figure or remove it.`);
      }
    }
  };

  output.keyFindings.forEach((point, index) => {
    checkPoint(point, `keyFindings[${index}]`);
    checkNumbers(point.text, point.sourceIds, `keyFindings[${index}]`);
  });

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
    output.figures.forEach((figure, index) => {
      checkIds(figure.sourceIds, `figures[${index}]`);
      checkNumbers(figure.value, figure.sourceIds, `figures[${index}]`);
      // A market size without a year cannot be compared or checked.
      if (!/\b(19|20)\d{2}\b/.test(`${figure.label} ${figure.unit} ${figure.scope}`)) {
        errors.push(`figures[${index}] ("${figure.label}") needs the year the estimate refers to, as stated by the source.`);
      }
    });
  } else {
    output.figures = [];
  }

  if (config.comparison === "none") {
    output.comparison = { columns: [], rows: [] };
  } else {
    // Models sometimes add a label column ("Criterion") on top of the row criteria. Drop it when every row is short by one.
    const matrix = output.comparison;
    if (matrix.rows.length > 0 && matrix.columns.length > 1 && matrix.rows.every((row) => row.cells.length === matrix.columns.length - 1)) {
      matrix.columns = matrix.columns.slice(1);
    }
    const { columns, rows } = matrix;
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

/** Numbers worth checking: not years and not small counts that writers spell differently. */
export function significantNumbers(text: string): string[] {
  const matches = text.replace(/,(?=\d{3})/g, "").match(/\d+(?:\.\d+)?/g) ?? [];
  return Array.from(new Set(matches)).filter((n) => {
    const value = Number(n);
    if (Number.isInteger(value) && value >= 1900 && value <= 2100) return false;
    return value >= 10 || n.includes(".");
  });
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
