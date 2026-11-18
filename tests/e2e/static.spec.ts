import { expect, test } from "@playwright/test";

test("home page renders in Danish", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "da");
});
