import { expect, test, type Page } from "@playwright/test";
import { fillHousehold, openPair } from "./helpers";

/**
 * After activating "Se summen" in the floating answer bar:
 * 1. The total panel and its "Forskel om året" heading sit completely below the sticky kommune names bar.
 * 2. Focus lands on #total (never falls back to <body> when the answer bar unmounts), and Tab continues into #total.
 */
async function expectTotalClearAndFocused(page: Page) {
  const total = page.getByTestId("total");
  await expect(total).toBeFocused();
  // Once #total is visible, the answer bar unmounts while focus stays on #total.
  await expect(page.getByTestId("phone-total")).toHaveCount(0);
  await expect(total).toBeFocused();

  const layout = await page.evaluate(() => {
    const names = document.querySelector("[data-testid=names]")!.getBoundingClientRect();
    const panel = document.getElementById("total")!.getBoundingClientRect();
    const heading = document.getElementById("h-total")!.getBoundingClientRect();
    const hit = document.elementFromPoint(heading.left + 10, heading.top + heading.height / 2);
    return {
      namesBottom: names.bottom,
      panelTop: panel.top,
      headingTop: heading.top,
      headingVisible: heading.top >= names.bottom && heading.bottom <= window.innerHeight,
      hitInsideTotal: !!hit?.closest("#total"),
    };
  });

  expect(layout.panelTop, `panel top ${layout.panelTop} sits under sticky names bottom ${layout.namesBottom}`).toBeGreaterThanOrEqual(layout.namesBottom);
  expect(layout.headingVisible, `heading top ${layout.headingTop} obscured by names bottom ${layout.namesBottom}`).toBe(true);
  expect(layout.hitInsideTotal, "elementFromPoint on the total heading did not hit #total").toBe(true);
}

for (const [label, viewport] of [
  ["phone 375", { width: 375, height: 800 }],
  ["tablet 768", { width: 768, height: 900 }],
  ["desktop 1440", { width: 1440, height: 900 }],
] as const) {
  test(`Se summen from below clears the sticky names bar and keeps focus on #total (${label})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await openPair(page, "101", "147");
    await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"] });

    // Scroll down into the detail blocks so the floating answer bar appears.
    await page.getByTestId("block-normering").scrollIntoViewIfNeeded();
    const bar = page.getByTestId("phone-total");
    await expect(bar).toBeVisible();

    // Activate via keyboard Enter: focus moves to #total and keeps its visible ring with rounded corners.
    await bar.focus();
    await page.keyboard.press("Enter");
    await expectTotalClearAndFocused(page);
    await expect(page.getByTestId("total")).toHaveCSS("outline-style", "solid");
    await expect(page.getByTestId("total")).toHaveCSS("border-top-left-radius", "16px");
    // URL stays on the pair without appending #total.
    await expect(page).toHaveURL(/\?a=101&b=147$/);

    // Next Tab enters the total panel (copy link), instead of restarting from the top of the page.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Kopiér link til sammenligningen" })).toBeFocused();
  });
}

test("Se summen tapped from the form on a phone clears the sticky names bar and focuses #total", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await openPair(page, "101", "147");
  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"] });

  // Scroll back to the top of the form; #total is below the viewport so the phone bar shows.
  await page.evaluate(() => window.scrollTo(0, 0));
  const bar = page.getByTestId("phone-total");
  await expect(bar).toBeVisible();

  await bar.click();
  await expectTotalClearAndFocused(page);
});
