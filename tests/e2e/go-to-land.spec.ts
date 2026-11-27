import { expect, test } from "@playwright/test";
import { openPair } from "./helpers";

// On a phone the grundskyld block sits far below the form. Without a grundværdi it shows only the promille; its
// button takes the reader back to the grundværdi field in one tap, focused, and the kroner line then replaces it.
test("grundskyld block: one tap back to the grundværdi field, then the kroner line appears", async ({ page }) => {
  await openPair(page, "101", "147");
  const block = page.getByTestId("block-grundskyld");
  await block.scrollIntoViewIfNeeded();
  const land = page.locator("#land");
  await expect(land).not.toBeInViewport();

  const btn = block.getByRole("button", { name: "Skriv en grundværdi" });
  const box = (await btn.boundingBox())!;
  expect(box.height).toBeGreaterThanOrEqual(44);
  await btn.tap();
  await expect(land).toBeFocused();
  await expect(land).toBeInViewport();

  await page.keyboard.type("1500000");
  await expect(page.locator('[data-line="grundskyld"]')).toHaveCount(1);
  await expect(page.getByTestId("go-to-land")).toHaveCount(0);
  await expect(land).toBeFocused();
  await expect(block).toContainText("Promillen ganget med 80 % af grundværdien.");
});
