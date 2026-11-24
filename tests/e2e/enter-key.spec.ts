import { expect, test, type Page } from "@playwright/test";

// Enter (the phone keyboard's "Gå"/"Udfør" key) in a kroner field is the reader saying "done". On a phone the total
// sits under the whole form, so Enter must bring the answer into view instead of doing nothing.

async function inView(page: Page, id: string) {
  return page.evaluate((id) => {
    const r = document.getElementById(id)!.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  }, id);
}

test("375 px: Enter after the pay brings the answer into view and focuses it", async ({ page }) => {
  await page.goto("/");
  const pay = page.locator("#income-0");
  await expect(pay).toHaveAttribute("enterkeyhint", "done");
  await pay.fill("480000");
  expect(await inView(page, "total")).toBe(false); // under the whole form before Enter
  await pay.press("Enter");
  await expect(page.getByTestId("total")).toBeFocused();
  expect(await inView(page, "total")).toBe(true);
  await expect(page.getByTestId("total-diff")).toBeVisible();
  await expect(pay).toHaveValue("480.000"); // regrouped, as on leaving the field
});

test("two adults: Enter goes on to the second pay while it is empty, then to the answer", async ({ page }) => {
  await page.goto("/");
  await page.getByText("2 voksne").click();
  const first = page.locator("#income-0");
  const second = page.locator("#income-1");
  await expect(first).toHaveAttribute("enterkeyhint", "next");
  await first.fill("480000");
  await first.press("Enter");
  await expect(second).toBeFocused();
  await expect(second).toHaveAttribute("enterkeyhint", "done");
  await second.fill("400000");
  await second.press("Enter");
  await expect(page.getByTestId("total")).toBeFocused();
  // With both pays typed, Enter in the first goes straight to the answer.
  await expect(first).toHaveAttribute("enterkeyhint", "done");
});

test("Enter on text that is not an amount shows why and keeps focus; an empty field keeps focus too", async ({ page }) => {
  await page.goto("/");
  const pay = page.locator("#income-0");
  await pay.fill("480.00"); // could still become 480.000, so no message while typing
  await expect(page.getByTestId("kr-invalid")).toHaveCount(0);
  await pay.press("Enter");
  await expect(pay).toBeFocused();
  await expect(pay).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("kr-invalid")).toBeVisible();
  await expect(page.getByTestId("total-diff")).toHaveCount(0); // never re-read as 480 kr.
  await pay.fill("");
  await pay.press("Enter");
  await expect(pay).toBeFocused();
});

test("1440 px: the total is already on screen, so Enter focuses it without moving the page", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const pay = page.locator("#income-0");
  await pay.fill("480000");
  const before = await page.evaluate(() => window.scrollY);
  expect(await inView(page, "total")).toBe(true);
  await pay.press("Enter");
  await expect(page.getByTestId("total")).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("1440 px: from the grundværdi field low on the form, Enter scrolls just enough to show the total", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const land = page.locator("#land");
  await land.fill("1500000");
  await land.press("Enter");
  await expect(page.getByTestId("total")).toBeFocused();
  expect(await inView(page, "total")).toBe(true);
});
