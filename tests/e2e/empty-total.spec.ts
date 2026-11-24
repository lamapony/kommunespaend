import { expect, test } from "@playwright/test";

// On a phone the total panel sits under the whole form. Its empty state asks for pay; the button takes the reader
// back to the pay field in one tap, focused, and the answer then shows without any more scrolling.
test("empty total: one tap back to the pay field, then the answer appears", async ({ page }) => {
  await page.goto("/");
  const total = page.getByTestId("total");
  await total.scrollIntoViewIfNeeded();
  const pay = page.locator("#income-0");
  await expect(pay).not.toBeInViewport();

  await page.getByTestId("go-to-pay").tap();
  await expect(pay).toBeFocused();
  await expect(pay).toBeInViewport();

  await page.keyboard.type("480000");
  // The empty state (and its button) is replaced by the answer; focus stays in the field.
  await expect(page.getByTestId("go-to-pay")).toHaveCount(0);
  await expect(pay).toBeFocused();
  await expect(page.getByTestId("phone-total")).toContainText("billigere om året");
});

test("empty total button is a full tap target and named by its verb", async ({ page }) => {
  await page.goto("/");
  const btn = page.getByRole("button", { name: "Skriv jeres løn" });
  await expect(btn).toBeVisible();
  const box = (await btn.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
});
