import { expect, test } from "@playwright/test";
import { fillHousehold, openPair } from "./helpers";

// The church box starts unticked. Once a pay puts tax in the sum, the total says that kirkeskat is not in it and
// offers one tap back to the box; the phone bar answer is read without the tax block in view.
test("total says kirkeskat is not in the sum and takes the reader to the church box", async ({ page }) => {
  await openPair(page, "101", "147");
  await expect(page.getByTestId("church-note")).toHaveCount(0); // no pay yet: no tax in the sum

  await fillHousehold(page, { pay: ["500000"], church: [false] });
  const note = page.getByTestId("church-note");
  await expect(note).toHaveText("Kirkeskat er ikke med, fordi ingen voksne er sat som medlem af folkekirken. Sæt kryds for folkekirken");

  const box = page.getByLabel("Voksen 1 er medlem af folkekirken");
  await page.getByTestId("total").scrollIntoViewIfNeeded();
  const btn = page.getByRole("button", { name: "Sæt kryds for folkekirken" });
  expect((await btn.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await btn.tap();
  await expect(box).toBeFocused();
  await expect(box).toBeInViewport();

  await page.keyboard.press("Space");
  await expect(box).toBeChecked();
  await expect(note).toHaveCount(0);
  await expect(page.locator('[data-line="kirkeskat"]')).toHaveCount(1);
});

test("no church note when the sum has no tax in it, or a box is ticked", async ({ page }) => {
  await openPair(page, "101", "147");
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  await expect(page.getByTestId("total-parts")).toHaveText("Pasning i alt for jeres husstand. Vejledende.");
  await expect(page.getByTestId("church-note")).toHaveCount(0);

  await fillHousehold(page, { pay: ["520000", "410000"], church: [false, true] });
  await expect(page.locator('[data-line="kirkeskat"]')).toHaveCount(1);
  await expect(page.getByTestId("church-note")).toHaveCount(0);
});
