import { test, expect } from "@playwright/test";
import { openPair } from "./helpers";

// An international types "Copenhagen", a Dane types "Høje Taastrup" or "Københavns Kommune". On main each of these
// showed "Ingen kommune hedder sådan" and the reader was stuck on the first step.
test("common spellings find the kommune and Enter picks it", async ({ page }) => {
  await openPair(page, "461", "751");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  const b = page.getByRole("combobox", { name: "Kommune B" });

  await a.click();
  await a.fill("Copenhagen");
  await expect(page.getByRole("option").first()).toHaveText("København (Copenhagen)");
  await page.keyboard.press("Enter");
  await expect(a).toHaveValue("København");
  await expect(page).toHaveURL(/\?a=101&b=751$/);

  for (const [typed, name, code] of [
    ["Høje Taastrup", "Høje-Taastrup", "169"],
    ["Koege", "Køge", "259"],
    ["Københavns Kommune", "København", "101"],
  ]) {
    await b.click();
    await b.fill(typed);
    await expect(page.getByRole("option").first()).toHaveText(name);
    await page.keyboard.press("Enter");
    await expect(b).toHaveValue(name);
    await expect(page).toHaveURL(new RegExp(`\\?a=101&b=${code}$`));
  }
});

test("a town name says to type the kommune's name", async ({ page }) => {
  await openPair(page, "101", "147");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.click();
  await a.fill("Hellerup");
  await expect(page.getByRole("option")).toHaveText("Ingen kommune hedder sådan. Skriv kommunens navn, ikke en by i kommunen.");
  await page.keyboard.press("Escape");
  await expect(a).toHaveValue("København");
});
