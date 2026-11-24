import { expect, test } from "@playwright/test";
import { GRUNDVAERDI_LOOKUP } from "../../src/lib/constants";
import { openPair } from "./helpers";

// Grundskyld is computed for a new buyer, who has no ejendomsvurdering of their own yet. The grundværdi hint says
// where any address's grundværdi is public, in a new tab, so the household typed on the page stays.
test("grundværdi hint: a buyer is told where to look the value up, without losing what they typed", async ({ page, context }) => {
  await openPair(page, "101", "147");
  const land = page.getByLabel(/Grundværdi/);
  await land.fill("1.500.000");

  // The hint is still the field's description, and now names the public lookup.
  const hintId = await land.getAttribute("aria-describedby");
  expect(hintId).toBe("land-hint");
  const hint = page.locator("#land-hint");
  await expect(hint).toContainText("Skal I købe, så søg adressen på Vurderingsportalen og skift kortet til grundværdi.");
  await expect(hint).toContainText("Bruges kun til grundskyld.");

  const link = hint.getByRole("link", { name: "Vurderingsportalen" });
  await expect(link).toHaveAttribute("href", GRUNDVAERDI_LOOKUP.url);
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);

  // Tapping it opens a new tab (not followed: no request leaves for a third-party origin in tests), and the typed
  // grundværdi and its grundskyld line stay on this page.
  await context.route("https://www.vurderingsportalen.dk/**", (r) => r.fulfill({ status: 200, body: "stub" }));
  const [popup] = await Promise.all([context.waitForEvent("page"), link.click()]);
  expect(popup.url()).toBe(GRUNDVAERDI_LOOKUP.url);
  await popup.close();
  await expect(page).toHaveURL(/\/\?a=101&b=147$/);
  await expect(land).toHaveValue("1.500.000");
  await expect(page.locator('[data-line="grundskyld"]')).toHaveCount(1);
});

test("method page names the same public lookup under Grundskyld", async ({ page }) => {
  await page.goto("/metode");
  const link = page.getByRole("link", { name: "Vurderingsstyrelsens Vurderingsportalen" });
  await expect(link).toHaveAttribute("href", GRUNDVAERDI_LOOKUP.url);
  await expect(link).toHaveAttribute("target", "_blank");
});
