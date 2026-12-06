export const RESEARCH_TYPES = [
  "industry",
  "product",
  "company",
  "feature",
  "differentiation",
  "opportunity",
] as const;

export type ResearchType = (typeof RESEARCH_TYPES)[number];

export function isResearchType(value: unknown): value is ResearchType {
  return typeof value === "string" && (RESEARCH_TYPES as readonly string[]).includes(value);
}

export type FieldConfig = {
  name: string;
  label: string;
  placeholder: string;
  required?: boolean;
  /** Comma separated list input. */
  list?: boolean;
  hint?: string;
};

export type SectionConfig = { id: string; heading: string };

export type ResearchTypeConfig = {
  type: ResearchType;
  number: string;
  label: string;
  /** One line shown on the selection screen. */
  description: string;
  /** Lead sentence on the scope form. */
  formIntro: string;
  fields: FieldConfig[];
  /** Body sections the model must produce, in display order. */
  sections: SectionConfig[];
  takeawaysHeading: string;
  /** Feature comparison and differentiation render a matrix. */
  comparison: "required" | "optional" | "none";
  opportunities: boolean;
  figures: boolean;
  examples: Array<Record<string, string>>;
};

export const EMPHASIS_OPTIONS = [
  "Balanced",
  "Customers",
  "Competition",
  "Pricing",
  "Risks",
  "Growth",
] as const;

export type Emphasis = (typeof EMPHASIS_OPTIONS)[number];

const emphasisField: FieldConfig = {
  name: "emphasis",
  label: "Research emphasis",
  placeholder: "Balanced",
};

export const RESEARCH_CONFIG: Record<ResearchType, ResearchTypeConfig> = {
  industry: {
    type: "industry",
    number: "01",
    label: "Industry brief",
    description: "Size a market, map its players and see the forces moving it.",
    formIntro: "Name a market. Horizon gathers public evidence on its size, players, buyers and direction.",
    fields: [
      { name: "market", label: "Industry or market", placeholder: "Wearable health technology", required: true },
      { name: "geography", label: "Geography", placeholder: "United States" },
      { name: "customer", label: "Target customer", placeholder: "Health-conscious consumers" },
      { name: "horizon", label: "Time horizon", placeholder: "Next three years" },
      emphasisField,
    ],
    sections: [
      { id: "market-size", heading: "Market size and growth" },
      { id: "players", heading: "Major players" },
      { id: "customers", heading: "Customers and buyers" },
      { id: "trends", heading: "Market and industry trends" },
      { id: "competition", heading: "Competitive dynamics" },
      { id: "risks", heading: "Challenges and risks" },
    ],
    takeawaysHeading: "Implications for product managers",
    comparison: "none",
    opportunities: false,
    figures: true,
    examples: [
      { market: "Wearable health technology", geography: "Global" },
      { market: "Electric vehicles", geography: "United States", customer: "First-time EV buyers" },
    ],
  },
  product: {
    type: "product",
    number: "02",
    label: "Product brief",
    description: "Understand what a product does, who buys it and what they say.",
    formIntro: "Name a company and one of its products. Horizon separates the company's claims from customer evidence.",
    fields: [
      { name: "company", label: "Company", placeholder: "Oura", required: true },
      { name: "product", label: "Product", placeholder: "Oura Ring", required: true },
      { name: "audience", label: "Target audience", placeholder: "Recreational athletes" },
      emphasisField,
    ],
    sections: [
      { id: "overview", heading: "Product overview" },
      { id: "capabilities", heading: "Core capabilities" },
      { id: "customers", heading: "Target customers" },
      { id: "use-cases", heading: "Key use cases" },
      { id: "pricing", heading: "Pricing and business model" },
      { id: "feedback", heading: "Customer feedback and pain points" },
      { id: "positioning", heading: "Positioning and alternatives" },
      { id: "opportunities-risks", heading: "Opportunities and risks" },
    ],
    takeawaysHeading: "Product manager takeaways",
    comparison: "none",
    opportunities: false,
    figures: false,
    examples: [
      { company: "Oura", product: "Oura Ring" },
      { company: "Notion", product: "Notion AI", audience: "Small teams" },
    ],
  },
  company: {
    type: "company",
    number: "03",
    label: "Company brief",
    description: "See how a company makes money, where it competes and where it is heading.",
    formIntro: "Name a company. Horizon summarizes its business, products and public strategy from published sources.",
    fields: [
      { name: "company", label: "Company", placeholder: "Airbnb", required: true },
      { name: "geography", label: "Geography", placeholder: "Global" },
      { name: "area", label: "Business area", placeholder: "Experiences and services" },
      emphasisField,
    ],
    sections: [
      { id: "overview", heading: "Company overview" },
      { id: "business-model", heading: "Business model" },
      { id: "products", heading: "Products and services" },
      { id: "markets", heading: "Target markets" },
      { id: "position", heading: "Competitive position" },
      { id: "developments", heading: "Recent developments" },
      { id: "direction", heading: "Strategic direction" },
      { id: "strengths-risks", heading: "Strengths and risks" },
    ],
    takeawaysHeading: "Implications for a product manager",
    comparison: "none",
    opportunities: false,
    figures: false,
    examples: [
      { company: "Airbnb" },
      { company: "Duolingo", area: "Language learning app" },
    ],
  },
  feature: {
    type: "feature",
    number: "04",
    label: "Feature comparison",
    description: "Compare how competing products handle the same capability.",
    formIntro: "Name a feature or capability. Add products to compare, or let Horizon find the relevant ones.",
    fields: [
      { name: "feature", label: "Feature or capability", placeholder: "Foldable phone displays", required: true },
      { name: "products", label: "Products to compare", placeholder: "Samsung Galaxy Z Fold, Google Pixel Fold", list: true, hint: "Separate with commas. Up to five." },
      { name: "criteria", label: "Comparison criteria", placeholder: "Durability, price, multitasking", list: true },
      { name: "segment", label: "User segment", placeholder: "Business travelers" },
    ],
    sections: [
      { id: "overview", heading: "Feature overview" },
      { id: "products", heading: "Relevant products" },
      { id: "differences", heading: "Availability and capability differences" },
      { id: "experience", heading: "Customer experience" },
      { id: "tradeoffs", heading: "Limitations and tradeoffs" },
      { id: "gaps", heading: "Gaps and opportunities" },
    ],
    takeawaysHeading: "Product implications",
    comparison: "required",
    opportunities: false,
    figures: false,
    examples: [
      { feature: "Foldable phone displays", products: "Samsung Galaxy Z Fold, Google Pixel Fold, OnePlus Open" },
      { feature: "AI meeting notes", products: "Zoom, Google Meet, Microsoft Teams" },
    ],
  },
  differentiation: {
    type: "differentiation",
    number: "05",
    label: "Competitive differentiation",
    description: "Find where a product stands apart and where rivals are ahead.",
    formIntro: "Name a company or product. Horizon compares it with alternatives and separates evidence from hypotheses.",
    fields: [
      { name: "subject", label: "Company or product", placeholder: "Notion", required: true },
      { name: "competitors", label: "Competitors", placeholder: "Coda, Confluence", list: true, hint: "Separate with commas. Up to five." },
      { name: "dimensions", label: "Comparison dimensions", placeholder: "Pricing, collaboration, AI features", list: true },
      { name: "segment", label: "Customer segment", placeholder: "Startups under 50 people" },
    ],
    sections: [
      { id: "context", heading: "Competitive context" },
      { id: "positioning", heading: "Market positioning" },
      { id: "differentiators", heading: "Key differentiators" },
      { id: "strengths-weaknesses", heading: "Strengths and weaknesses" },
      { id: "perception", heading: "Customer perception" },
      { id: "underserved", heading: "Underserved needs" },
      { id: "opportunities", heading: "Differentiation opportunities" },
    ],
    takeawaysHeading: "Prioritized product recommendations",
    comparison: "required",
    opportunities: false,
    figures: false,
    examples: [
      { subject: "Notion", competitors: "Coda, Confluence" },
      { subject: "Linear", competitors: "Jira, Asana", segment: "Software teams" },
    ],
  },
  opportunity: {
    type: "opportunity",
    number: "06",
    label: "Opportunity brief",
    description: "Test whether a customer problem is worth building for.",
    formIntro: "Describe a market, customer problem or opportunity area. Horizon looks for evidence of unmet needs.",
    fields: [
      { name: "area", label: "Market, problem or opportunity", placeholder: "Research workflows for small product teams", required: true },
      { name: "users", label: "Target users", placeholder: "Product managers at startups" },
      { name: "geography", label: "Geography", placeholder: "North America" },
      { name: "context", label: "Existing product context", placeholder: "We sell a project management tool" },
      emphasisField,
    ],
    sections: [
      { id: "problem", heading: "Customer problem" },
      { id: "segments", heading: "Affected customer segments" },
      { id: "unmet-needs", heading: "Evidence of unmet needs" },
      { id: "signals", heading: "Market signals" },
      { id: "solutions", heading: "Existing solutions and substitutes" },
      { id: "risks", heading: "Risks and unknowns" },
    ],
    takeawaysHeading: "Suggested validation experiments",
    comparison: "none",
    opportunities: true,
    figures: false,
    examples: [
      { area: "Research workflows for small product teams", users: "Product managers at startups" },
      { area: "Sleep tracking for shift workers", users: "Nurses and warehouse staff" },
    ],
  },
};

export const RESEARCH_LIST = RESEARCH_TYPES.map((type) => RESEARCH_CONFIG[type]);
