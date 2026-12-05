import { expect, test, type Page, type Route } from "@playwright/test";
import industry from "../../lib/samples/industry.json";
import product from "../../lib/samples/product.json";
import company from "../../lib/samples/company.json";
import feature from "../../lib/samples/feature.json";
import differentiation from "../../lib/samples/differentiation.json";
import opportunity from "../../lib/samples/opportunity.json";

const SAMPLES = { industry, product, company, feature, differentiation, opportunity } as const;
type T = keyof typeof SAMPLES;
const REQUIRED: Record<T, Record<string, string>> = {
  industry: { "Industry or market": "Electric vehicles" },
  product: { Company: "Oura", Product: "Oura Ring" },
  company: { Company: "Airbnb" },
  feature: { "Feature or capability": "Foldable phone displays" },
  differentiation: { "Company or product": "Linear" },
  opportunity: { "Market, problem or opportunity": "Research workflows for small product teams" },
};

type Captured = { body?: Record<string, unknown> };

/** Replaces the live API with a deterministic NDJSON stream built from the sample brief. */
async function mockResearch(page: Page, type: T, captured: Captured = {}, mode: "ok" | "error" = "ok") {
  await page.route("**/api/research", async (route: Route) => {
    captured.body = route.request().postDataJSON();
    const stages = ["scope", "retrieving", "synthesizing", "checking"].map((stage) =>
      JSON.stringify({ event: "stage", stage, detail: stage === "synthesizing" ? { sourceCount: 8 } : undefined }),
    );
    const last =
      mode === "ok"
        ? JSON.stringify({ event: "result", brief: { ...SAMPLES[type], id: `brief-e2e-${type}`, mode: "live" }, meta: { model: "test", sourceCount: 8, repaired: false, latencyMs: 1 } })
        : JSON.stringify({ event: "error", code: "provider", message: "The research service returned an error (500).", retryable: true });
    await route.fulfill({ status: 200, contentType: "application/x-ndjson", body: [...stages, last].join("\n") + "\n" });
  });
}

async function fillRequired(page: Page, type: T) {
  for (const [label, value] of Object.entries(REQUIRED[type])) {
    await page.getByLabel(label, { exact: false }).first().fill(value);
  }
}

test("home shows the six research types and no horizontal overflow @mobile", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "What do you want to research?" })).toBeVisible();
  const cards = page.getByRole("list", { name: "Research types" }).getByRole("listitem");
  await expect(cards).toHaveCount(6);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

for (const type of Object.keys(SAMPLES) as T[]) {
  test(`${type} brief generates, renders and is saved`, async ({ page }) => {
    const captured: Captured = {};
    await mockResearch(page, type, captured);
    await page.goto(`/research/${type}`);
    await fillRequired(page, type);
    await page.getByRole("button", { name: /Generate brief/ }).click();
    await expect(page).toHaveURL(new RegExp(`/brief/brief-e2e-${type}`));
    await expect(page.getByRole("heading", { level: 1, name: SAMPLES[type].title })).toBeVisible();
    await expect(page.getByText("Live research", { exact: true })).toBeVisible();
    expect(captured.body?.type).toBe(type);

    await page.goto("/library");
    await expect(page.getByRole("link", { name: SAMPLES[type].title })).toBeVisible();
    await page.getByRole("link", { name: SAMPLES[type].title }).click();
    await expect(page.getByRole("heading", { level: 1, name: SAMPLES[type].title })).toBeVisible();
  });
}

test("feature comparison shows the comparison matrix", async ({ page }) => {
  await page.goto("/sample/feature");
  const table = page.getByRole("table").first();
  await expect(table).toBeVisible();
  expect(await table.getByRole("columnheader").count()).toBeGreaterThanOrEqual(3);
});

test("Evidence Lens opens from a citation and links to the source", async ({ page }) => {
  await page.goto("/sample/industry");
  await page.getByRole("button", { name: /Show source 1$/ }).first().click();
  const lens = page.getByRole("dialog");
  await expect(lens).toBeVisible();
  await expect(lens.getByRole("heading", { level: 2 })).toHaveText(industry.sources[0].title);
  const link = lens.getByRole("link", { name: /Open original source/ });
  await expect(link).toHaveAttribute("href", industry.sources[0].url);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await page.keyboard.press("Escape");
  await expect(lens).toBeHidden();
});

test("feedback persists and changes the next request's preferences", async ({ page }) => {
  await page.goto("/sample/differentiation");
  await page.locator("#section-perception").getByRole("button", { name: "More like this" }).click();
  await expect(page.getByText(/more customer evidence/)).toBeVisible();
  await page.goto("/preferences");
  await expect(page.getByLabel("More customer evidence")).toBeChecked();

  const captured: Captured = {};
  await mockResearch(page, "company", captured);
  await page.goto("/research/company");
  await fillRequired(page, "company");
  await page.getByRole("button", { name: /Generate brief/ }).click();
  await expect(page).toHaveURL(/\/brief\//);
  expect(captured.body?.preferences).toEqual(["customerEvidence"]);

  await page.goto("/preferences");
  await page.getByRole("button", { name: "Reset preferences" }).click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByLabel("More customer evidence")).not.toBeChecked();
});

test("schedules persist and run now starts the saved research", async ({ page }) => {
  await page.goto("/research/company");
  await fillRequired(page, "company");
  await page.getByRole("button", { name: "Schedule instead" }).click();
  await page.getByLabel("Repeat this research").selectOption("monthly");
  await page.getByRole("button", { name: "Save schedule" }).click();
  await expect(page.getByText(/Saved\. Every month/)).toBeVisible();

  await page.goto("/scheduled");
  await expect(page.getByRole("heading", { name: "Company brief: Airbnb" })).toBeVisible();
  await expect(page.getByText(/Next due/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Company brief: Airbnb" })).toBeVisible();

  const captured: Captured = {};
  await mockResearch(page, "company", captured);
  await page.getByRole("link", { name: "Run now" }).click();
  await expect(page).toHaveURL(/\/brief\//);
  expect((captured.body?.input as Record<string, string>).company).toBe("Airbnb");
  await page.goto("/scheduled");
  await expect(page.getByText(/Last run/)).toBeVisible();
});

test("print action is available and print layout hides controls", async ({ page }) => {
  await page.goto("/sample/opportunity");
  await expect(page.getByRole("button", { name: "Print or save PDF" })).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.getByRole("button", { name: "Print or save PDF" })).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Primary" })).toBeHidden();
  await expect(page.getByRole("heading", { name: "Sources" })).toBeVisible();
});

test("errors keep the user's input and allow retry", async ({ page }) => {
  await mockResearch(page, "industry", {}, "error");
  await page.goto("/research/industry");
  await fillRequired(page, "industry");
  await page.getByRole("button", { name: /Generate brief/ }).click();
  await expect(page.getByRole("alert").filter({ hasText: "could not be completed" })).toBeVisible();
  await expect(page.getByLabel("Industry or market", { exact: false })).toHaveValue("Electric vehicles");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
});

test("required fields are validated inline", async ({ page }) => {
  await page.goto("/research/product");
  await page.getByRole("button", { name: /Generate brief/ }).click();
  await expect(page.getByText("Enter a company.")).toBeVisible();
  await expect(page.getByLabel("Company", { exact: false }).first()).toBeFocused();
});

test("examples fill the form @mobile", async ({ page }) => {
  await page.goto("/research/feature");
  await page.getByRole("button", { name: "Foldable phone displays" }).click();
  await expect(page.getByLabel("Feature or capability", { exact: false })).toHaveValue("Foldable phone displays");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("sample briefs work without an API key and are labelled @mobile", async ({ page }) => {
  for (const type of Object.keys(SAMPLES) as T[]) {
    await page.goto(`/sample/${type}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(SAMPLES[type].title);
    await expect(page.getByText(/This is a sample brief/)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${type} overflow`).toBeLessThanOrEqual(0);
  }
});

test("mobile navigation reaches every destination @mobile", async ({ page }) => {
  await page.goto("/");
  for (const name of ["Library", "Scheduled", "Preferences", "New research"]) {
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name }).click();
    await expect(page.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
});
