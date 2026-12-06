import type { Brief } from "@/lib/research/schemas";
import type { ResearchType } from "@/lib/research/types";
import industry from "./industry.json";
import product from "./product.json";
import company from "./company.json";
import feature from "./feature.json";
import differentiation from "./differentiation.json";
import opportunity from "./opportunity.json";

/** Curated, clearly labelled sample briefs. They are never presented as live research. */
export const SAMPLE_BRIEFS: Record<ResearchType, Brief> = {
  industry: industry as Brief,
  product: product as Brief,
  company: company as Brief,
  feature: feature as Brief,
  differentiation: differentiation as Brief,
  opportunity: opportunity as Brief,
};

export function getSampleBrief(type: ResearchType): Brief {
  return SAMPLE_BRIEFS[type];
}
