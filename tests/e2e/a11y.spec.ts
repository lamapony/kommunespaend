import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { fillHousehold, findKommune, openPair } from "./helpers";

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  const bad = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`);
  if (summary.length) console.log(`axe on ${page.url()}:\n${summary.join("\n")}`);
  expect(bad.map((v) => v.id), summary.join("\n")).toEqual([]);
}

/** Every visible interactive element is at least 44 × 44 px (checkboxes count via their 44 px label). */
async function tapTargets(page: Page) {
  const small = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>("a, button, input, select, [role=option]")]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1 || getComputedStyle(e).visibility === "hidden") return false;
        if (e.closest("[hidden]")) return false;
        if (e instanceof HTMLInputElement && (e.type === "checkbox" || e.type === "radio")) {
          const l = e.closest("label")?.getBoundingClientRect();
          return !l || l.height < 44;
        }
        return r.height < 43.5 || r.width < 43.5;
      })
      .map((e) => `${e.tagName} "${(e.textContent || e.getAttribute("aria-label") || e.id).trim().slice(0, 40)}" ${Math.round(e.getBoundingClientRect().width)}×${Math.round(e.getBoundingClientRect().height)}`),
  );
  expect(small, small.join("\n")).toEqual([]);
}

async function noHorizontalScroll(page: Page) {
  const w = await page.evaluate(() => window.innerWidth);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
}

test("axe + tap targets + no overflow: empty comparator", async ({ page }) => {
  await openPair(page, "101", "147");
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
});

test("axe + tap targets + no overflow: full result with a missing care type", async ({ page }) => {
  await openPair(page, "101", "563");
  await fillHousehold(page, { children: ["dagpleje", "vuggestue"], land: "1500000" });
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
});

test("axe + tap targets + no overflow: invalid amount and a lunch rate missing in one kommune", async ({ page }) => {
  await openPair(page, "101", "510");
  await fillHousehold(page, { pay: ["-50.000"], church: [false], children: ["vuggestue", "boernehave"] });
  await page.getByLabel(/Grundværdi/).click();
  await expect(page.getByTestId("kr-invalid")).toBeVisible();
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
});

/**
 * A missing-cell text in a half-width column must wrap inside its card, not run past it (375 px). The kommune with a
 * missing care type comes from the extract (Haderslev's dagpleje when it is still '..'), and the cell must show its
 * missing marker first, so the test cannot pass on a published figure.
 */
test("missing-cell text wraps inside its column", async ({ page }) => {
  const series = "F47";
  const missing = findKommune((care) => care[series] === null, "510");
  test.skip(!missing, `no kommune has ${series} '..' in this extract`);
  const other = findKommune((care) => care[series] !== null, "101", [missing!])!;
  await openPair(page, other, missing!);
  const fig = page.locator(`[data-figure="RES88:${missing}:${series}"]`).first();
  await expect(fig).toHaveAttribute("data-missing", /.*/);
  await expect(fig).toHaveText("Findes ikke i kommunen");
  const col = fig.locator("xpath=ancestor::div[contains(@class,'border-l-2')][1]");
  const [f, c] = await Promise.all([fig.boundingBox(), col.boundingBox()]);
  expect(f!.x + f!.width).toBeLessThanOrEqual(c!.x + c!.width + 0.5);
});

test("axe: open combobox list", async ({ page }) => {
  await openPair(page, "101", "147");
  await page.getByRole("combobox", { name: "Kommune A" }).fill("ho");
  await expect(page.getByRole("listbox", { name: "Kommune A" })).toBeVisible();
  await axe(page);
});

for (const path of ["/kommune/koebenhavn", "/kommune/fanoe", "/metode"]) {
  test(`axe + tap targets + no overflow: ${path}`, async ({ page }) => {
    await page.goto(path);
    await axe(page);
    await tapTargets(page);
    await noHorizontalScroll(page);
  });
}

// WCAG 1.4.10 Reflow: no horizontal scroll at 320 CSS px with a full result.
test("reflow at 320 px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openPair(page, "157", "860");
  await fillHousehold(page, { children: ["boernehave"], land: "900000" });
  await noHorizontalScroll(page);
});

// Round 3: Windows contrast themes drop background colours. The data marks must be redrawn in the system text colour,
// and chosen states that were only a fill must stay visible.
test.describe("forced colours", () => {
  test.use({ forcedColors: "active" });
  const painted = (loc: import("@playwright/test").Locator) =>
    loc.evaluate((e) => {
      const s = getComputedStyle(e);
      return { bg: s.backgroundColor, color: s.color };
    });

  test("difference bar, axis and the picked option keep their picture", async ({ page }) => {
    await openPair(page, "101", "147");
    await fillHousehold(page, { pay: ["500000"], church: [false] });
    const bar = page.locator('[data-line="kommuneskat"] [data-testid="bar"]');
    const { bg, color } = await painted(bar);
    expect(bg).not.toBe("rgba(0, 0, 0, 0)");
    // Drawn in CanvasText: the same colour as the text around it.
    expect(bg).toBe(await page.locator('[data-line="kommuneskat"] h4').evaluate((e) => getComputedStyle(e).color));
    expect(color).toBeTruthy();
    const picked = page.locator("[data-selected]");
    await expect(picked).toHaveCount(1);
    const p = await painted(picked);
    expect(p.bg).not.toBe(await page.locator("main").evaluate((e) => getComputedStyle(e).backgroundColor));
  });

  test("kommune page strip dot and national tick stay visible", async ({ page }) => {
    await page.goto("/kommune/koebenhavn");
    const dot = page.locator('[data-testid="block-skat"] [data-mark="dot"]').first();
    expect((await painted(dot)).bg).not.toBe("rgba(0, 0, 0, 0)");
    const panel = page.getByTestId("block-skat");
    expect(await panel.evaluate((e) => getComputedStyle(e).borderTopWidth)).toBe("1px");
  });
});

test("404: axe, tap targets, and the kommune finder goes to the page", async ({ page }) => {
  await page.goto("/findes-ikke");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Siden findes ikke");
  await axe(page);
  await tapTargets(page);
  await noHorizontalScroll(page);
  const finder = page.getByRole("combobox", { name: "Find en kommune" });
  await finder.fill("fan");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/kommune\/fanoe\/?$/);
});
