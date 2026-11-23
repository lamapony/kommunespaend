import { expect, test, type Page } from "@playwright/test";
import { fillHousehold, openPair } from "./helpers";

// The fixed answer bar at the bottom of the screen must never sit over content: not over the footer (its method link
// and disclaimer) at the end of the page, and not over a field that gets keyboard focus while the bar is shown.

const bar = (page: Page) => page.getByTestId("phone-total");

async function barTop(page: Page) {
  return page.evaluate(() => document.querySelector('[data-testid="answer-bar"]')!.getBoundingClientRect().top);
}

/** The element a tap at the centre of `selector` would hit is inside `selector`. */
async function tappable(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const el = document.querySelector(sel)!;
    const r = el.getBoundingClientRect();
    const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!hit && el.contains(hit);
  }, selector);
}

for (const width of [375, 1440]) {
  test(`${width} px: at the end of the page the footer clears the answer bar`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await openPair(page, "461", "751");
    await fillHousehold(page, { pay: ["480000"], church: [false] });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(bar(page)).toBeVisible();

    const footer = page.locator("footer");
    const link = footer.getByRole("link", { name: "Metode, kilder og begrænsninger" });
    await expect(link).toBeVisible();
    const box = (await footer.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual((await barTop(page)) + 0.5);
    expect(await tappable(page, "footer a")).toBe(true);
  });
}

test("a field reached with Tab while the bar is shown is not hidden under it", async ({ page }) => {
  await openPair(page, "461", "751");
  await fillHousehold(page, { pay: ["480000", "420000"], church: [false, false] });
  const income = page.getByLabel("Voksen 2: løn før skat om året");
  // The field just below the screen, so Tab has to scroll it up to the bottom edge, where the bar is.
  await income.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - window.innerHeight + 10));
  await expect(bar(page)).toBeVisible();
  await page.getByLabel("Voksen 1 er medlem af folkekirken").evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
  await page.keyboard.press("Tab");
  await expect(income).toBeFocused();
  await expect(bar(page)).toBeVisible();
  const r = (await income.boundingBox())!;
  expect(r.y + r.height).toBeLessThanOrEqual((await barTop(page)) + 0.5);
});

test("room under the footer only while there is an answer; the bar stays hidden while the total is on screen", async ({ page }) => {
  const padding = () => page.evaluate(() => getComputedStyle(document.body).paddingBottom);
  await openPair(page, "461", "751");
  expect(await padding()).toBe("0px");
  await fillHousehold(page, { pay: ["480000"], church: [false] });
  await page.getByTestId("total").scrollIntoViewIfNeeded();
  // Total panel on screen: the bar is there for measuring only, not visible and not reachable.
  await expect(bar(page)).toBeHidden();
  expect(Number.parseFloat(await padding())).toBeGreaterThan(40);
  await page.getByLabel("Voksen 1: løn før skat om året").fill("");
  await expect(bar(page)).toHaveCount(0);
  expect(await padding()).toBe("0px");
});
