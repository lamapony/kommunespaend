import { expect, test, type Page } from "@playwright/test";
import { nameOf } from "./helpers";

// The static page is built with the default pair (København, Frederiksberg). A shared link (?a=&b=) is applied after
// hydration, so until then the build-time pair, its rates and its "billigere" bars must not be on screen.

/** Hold every JavaScript chunk until `release()` is called, so the page stays un-hydrated as on a slow phone. */
async function holdScripts(page: Page) {
  let release!: () => void;
  const gate = new Promise<void>((r) => (release = r));
  await page.route("**/_next/static/chunks/**", async (route) => {
    await gate;
    await route.continue();
  });
  return release;
}

test("shared link: the build-time pair never shows before the pair from the link", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto("/?a=461&b=751", { waitUntil: "domcontentloaded" });
  const names = page.getByTestId("names");
  const note = page.getByTestId("pair-loading");
  await expect(note).toBeVisible();
  await expect(note).toHaveText("Åbner de to kommuner fra linket.");
  await expect(names).toBeHidden();
  await expect(page.getByTestId("block-pasning")).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toBeHidden();

  release();
  await expect(names).toBeVisible();
  await expect(names).toContainText(nameOf("461"));
  await expect(names).toContainText(nameOf("751"));
  await expect(names).not.toContainText(nameOf("101"));
  await expect(note).toBeHidden();
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("461"));
});

test("shared link: the comparator is never hidden for good when the scripts fail", async ({ page }) => {
  await page.route("**/_next/static/chunks/**", (route) => route.abort());
  await page.goto("/?a=461&b=751", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("names")).toBeHidden();
  // Safety net: after a few seconds the server-rendered comparator shows, as it did before this change.
  await expect(page.getByTestId("names")).toBeVisible({ timeout: 8_000 });
  await expect(page.getByTestId("pair-loading")).toBeHidden();
});

test("no pair in the address: the comparator shows at once, before the scripts run", async ({ page }) => {
  const release = await holdScripts(page);
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await expect(page.getByTestId("names")).toBeVisible();
  await expect(page.getByTestId("names")).toContainText(nameOf("101"));
  await expect(page.getByTestId("pair-loading")).toBeHidden();
  release();
});
