import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { nameOf } from "./helpers";

const out = path.resolve(__dirname, "../../out");

// A reader who lands on a kommune page from search could only compare it with København (Frederiksberg on the
// København page). The page now ends with a picker for the other kommune that goes straight to that pair.

test("kommune page ends with a compare link in the static HTML (works without JavaScript)", () => {
  const odense = readFileSync(path.join(out, "kommune", "odense.html"), "utf8");
  expect(odense).toContain('data-testid="block-sammenlign"');
  const link = (html: string) => html.match(/<a[^>]*data-testid="compare-picker-link"[^>]*>/)?.[0] ?? "";
  expect(link(odense)).toContain('href="/?a=461&amp;b=101"');
  const kbh = readFileSync(path.join(out, "kommune", "koebenhavn.html"), "utf8");
  expect(link(kbh)).toContain('href="/?a=101&amp;b=147"');
});

test("picking the other kommune on a kommune page opens that pair on the comparator", async ({ page }) => {
  await page.goto("/kommune/odense");
  const block = page.getByTestId("block-sammenlign");
  const picker = block.getByRole("combobox", { name: "Sammenlign Odense med" });
  await expect(picker).toHaveValue(nameOf("101"));
  // The page itself is not in the list: comparing Odense with Odense says nothing.
  const list = block.getByRole("listbox");
  await expect(async () => {
    await picker.click();
    await expect(list).toBeVisible({ timeout: 500 });
  }).toPass();
  await picker.fill("odense");
  await expect(list.getByRole("option", { name: "Odense" })).toHaveCount(0);

  await picker.fill("aarhus");
  await picker.press("Enter");
  await expect(picker).toHaveValue("Aarhus");
  const link = block.getByTestId("compare-picker-link");
  await expect(link).toHaveAttribute("href", "/?a=461&b=751");
  await expect(link).toHaveAccessibleName("Se forskellen om året: Odense og Aarhus");

  await link.click();
  await expect(page).toHaveURL(/\/\?a=461&b=751$/);
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue("Odense");
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue("Aarhus");
});
