import { expect, test } from "@playwright/test";
import { nameOf } from "./helpers";

// Funnel from a kommune page (the 98 landing pages) to the comparator: the reader picks the other kommune on the
// page, and the comparator opens on exactly that pair. Before, "Sammenlign <kommune>" always paired it with København.
test("kommune page: pick the other kommune and the comparator opens on that pair", async ({ page }) => {
  await page.goto("/kommune/fanoe");
  const form = page.getByTestId("compare-with");
  const select = form.getByLabel("Sammenlign Fanø med");
  // The page's own kommune is not offered; the other 97 are.
  await expect(select.locator('option[value="563"]')).toHaveCount(0);
  await expect(select.locator("option:not([disabled])")).toHaveCount(97);

  // Nothing chosen: the form does not submit, the reader stays on the page.
  await form.getByRole("button", { name: "Sammenlign" }).click();
  await expect(page).toHaveURL(/\/kommune\/fanoe$/);

  await select.selectOption("461");
  await form.getByRole("button", { name: "Sammenlign" }).click();
  await expect(page).toHaveURL(/\/\?a=563&b=461$/);
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf("563"));
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(nameOf("461"));
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("the kommune page form still sends only the two codes", async ({ page }) => {
    await page.goto("/kommune/aarhus");
    await page.getByLabel("Sammenlign Aarhus med").selectOption("101");
    await page.getByRole("button", { name: "Sammenlign" }).click();
    await expect(page).toHaveURL(/\/\?a=751&b=101$/);
  });
});
