export type ProductResearchRequest = {
  mode: "product";
  product: string;
  industry?: string;
  competitors: string[];
};

export type IndustryResearchRequest = {
  mode: "industry";
  industry: string;
  companies: string[];
};

export type ResearchRequest =
  | ProductResearchRequest
  | IndustryResearchRequest;

export type ResearchRequestValidation =
  | { valid: true; request: ResearchRequest }
  | { valid: false; message: string };

export function parseResearchRequest(value: unknown): ResearchRequest | null {
  if (!value || typeof value !== "object") return null;

  const candidate = value as Record<string, unknown>;
  if (candidate.mode === "product") {
    if (typeof candidate.product !== "string" || !candidate.product.trim()) {
      return null;
    }
    if (
      candidate.industry !== undefined &&
      typeof candidate.industry !== "string"
    ) {
      return null;
    }
    if (!isStringArray(candidate.competitors)) return null;

    return {
      mode: "product",
      product: candidate.product.trim(),
      ...(typeof candidate.industry === "string" && candidate.industry.trim()
        ? { industry: candidate.industry.trim() }
        : {}),
      competitors: candidate.competitors.map((name) => name.trim()).filter(Boolean),
    };
  }

  if (candidate.mode === "industry") {
    if (typeof candidate.industry !== "string" || !candidate.industry.trim()) {
      return null;
    }
    if (!isStringArray(candidate.companies)) return null;

    return {
      mode: "industry",
      industry: candidate.industry.trim(),
      companies: candidate.companies.map((name) => name.trim()).filter(Boolean),
    };
  }

  return null;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function splitNames(value: string): string[] {
  return value
    .split(",")
    .map((name) => name.trim())
    .filter(Boolean);
}

export function validateResearchRequest(
  mode: ResearchRequest["mode"],
  primaryName: string,
  secondaryName: string,
  listInput: string,
): ResearchRequestValidation {
  const name = primaryName.trim();

  if (!name) {
    return {
      valid: false,
      message:
        mode === "product"
          ? "Enter a product or company name to begin."
          : "Enter an industry or market name to begin.",
    };
  }

  if (mode === "product") {
    return {
      valid: true,
      request: {
        mode,
        product: name,
        ...(secondaryName.trim() && { industry: secondaryName.trim() }),
        competitors: splitNames(listInput),
      },
    };
  }

  return {
    valid: true,
    request: {
      mode,
      industry: name,
      companies: splitNames(listInput),
    },
  };
}
