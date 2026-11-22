import { test, expect } from "@playwright/test";
import { fillHousehold, nameOf, openPair } from "./helpers";

// A phone reader types the kommune name and taps the next field instead of the list. On main the name was thrown
// away and the answer compared København with Frederiksberg.
test("a kommune name typed in full is kept when the reader taps the next field", async ({ page }) => {
  await openPair(page, "101", "147");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.click();
  await a.fill("odense");
  await page.getByLabel("Voksen 1: løn før skat om året").click();
  await expect(a).toHaveValue("Odense");
  await expect(page).toHaveURL(/\?a=461&b=147$/);

  const b = page.getByRole("combobox", { name: "Kommune B" });
  await b.click();
  await b.fill("fano");
  await page.getByLabel("Voksen 1: løn før skat om året").click();
  await expect(b).toHaveValue(nameOf("563"));
  await expect(page).toHaveURL(/\?a=461&b=563$/);

  await fillHousehold(page, { pay: ["480000"], church: [false] });
  const total = page.getByTestId("total");
  await expect(total).toContainText("Odense");
  await expect(total).toContainText("Fanø");
  await expect(total).not.toContainText("København");
});

test("text that names no single kommune never picks one", async ({ page }) => {
  await openPair(page, "101", "147");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  for (const typed of ["ho", "xyz", ""]) {
    await a.click();
    await a.fill(typed);
    await page.getByLabel("Voksen 1: løn før skat om året").click();
    await expect(a).toHaveValue("København");
    await expect(page).toHaveURL(/\?a=101&b=147$/);
  }
});
