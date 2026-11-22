import { expect, test, type Page } from "@playwright/test";
import { nameOf } from "./helpers";

// The static HTML is built with København and Frederiksberg. A link to another pair must never show that default
// pair (and its figures) while the app script is still loading.

/** Holds back the app's JS until the returned function is called. */
async function holdScripts(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/_next/static/chunks/**", async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

test("a shared link hides the default pair until it shows the linked pair", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto("/?a=461&b=751", { waitUntil: "domcontentloaded" });
  const comparator = page.locator("[data-comparator]");
  await expect(comparator).toBeAttached();
  // Before hydration: hidden, but its space is kept (nothing moves when it appears).
  await expect(comparator).toBeHidden();
  expect((await comparator.boundingBox())?.height ?? 0).toBeGreaterThan(300);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  release();
  await expect(comparator).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("461"));
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(nameOf("751"));
  await expect(page.locator("#pair-pending")).toHaveCount(0);
});

test("the plain front page shows the comparator at once, before the app script runs", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.locator("[data-comparator]")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("101"));
  release();
});

test("if the app script never loads, the comparator is shown again after a few seconds", async ({ page }) => {
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
  await page.goto("/?a=461&b=751", { waitUntil: "domcontentloaded" });
  const comparator = page.locator("[data-comparator]");
  await expect(comparator).toBeHidden();
  await expect(comparator).toBeVisible({ timeout: 8000 });
});
