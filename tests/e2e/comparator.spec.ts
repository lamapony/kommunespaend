import { expect, test } from "@playwright/test";
import { RAW, fillHousehold, findKommune, kr, nameOf, num, openPair, pct } from "./helpers";

// Live-data expectations are derived from data/statbank (the refreshed extract), never typed in, so the weekly
// data refresh can update a rate without editing tests. Fixed arithmetic lives in tests/unit/model.test.ts.
const TAX = RAW.PSKAT.data;
const CARE = RAW.RES88.data;
/** Municipal tax base for gross pay, 2026 rules (docs/MODEL.md): 500.000 → 339.500, 450.000 → 299.425. */
const BASE_500K = 339_500;
const BASE_450K = 299_425;

test("happy path at 375 px: pick København and Frederiksberg by typing, see per-line and total difference", async ({ page }) => {
  await page.goto("/");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.click();
  await a.fill("køb");
  await expect(page.getByRole("option", { name: "København" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(a).toHaveValue("København");

  const b = page.getByRole("combobox", { name: "Kommune B" });
  await b.click();
  await b.fill("frederiksb");
  await page.getByRole("option", { name: "Frederiksberg" }).click();
  await expect(b).toHaveValue("Frederiksberg");
  await expect(page).toHaveURL(/\?a=101&b=147$/);

  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"], land: "2000000" });

  // Tax-rate inputs equal the PSKAT cells.
  const k = page.locator('[data-line="kommuneskat"]');
  await expect(k.locator('[data-figure="PSKAT:101:KOM"]')).toHaveText(pct(TAX["101"].KOM!));
  await expect(k.locator('[data-figure="PSKAT:147:KOM"]')).toHaveText(pct(TAX["147"].KOM!));
  // docs/MODEL.md, case 1: 339.500 kr. × the kommuneskat rate (79.409 kr. at 23,39 %, 83.178 kr. at 24,50 %).
  await expect(k.locator("[data-computed]").first()).toHaveText(kr((BASE_500K * TAX["101"].KOM!) / 100));
  await expect(k.locator("[data-computed]").nth(1)).toHaveText(kr((BASE_500K * TAX["147"].KOM!) / 100));

  const lines = page.getByTestId("line");
  await expect(lines).toHaveCount(3); // kommuneskat, vuggestue (with its lunch), grundskyld
  const total = page.getByTestId("total");
  await expect(total).toContainText(/(København|Frederiksberg) er/);
  await expect(total).toContainText("billigere om året");
  // Kbh − Frb: skat + vuggestue + frokost (only when both publish it) + grundskyld on 80 % of 2.000.000 kr.
  const lunchBoth = CARE["101"].F58 !== null && CARE["147"].F58 !== null;
  const expected =
    (BASE_500K * (TAX["101"].KOM! - TAX["147"].KOM!)) / 100 +
    (CARE["101"].F03! - CARE["147"].F03!) +
    (lunchBoth ? CARE["101"].F58! - CARE["147"].F58! : 0) +
    (1_600_000 * (TAX["101"].GRUND! - TAX["147"].GRUND!)) / 1000;
  const shown = num((await page.getByTestId("total-diff").textContent())!);
  expect(shown).toBe(Math.round(Math.abs(expected)));
});

test("a care type that does not exist ('..') says so and leaves the total", async ({ page }) => {
  // Fanø (563) has no dagpleje in RES88 2026 (F47 = '..'); after a refresh, any kommune without dagpleje.
  const a = findKommune((c) => c.F47 !== null, "101")!;
  const b = findKommune((c) => c.F47 === null, "563");
  test.skip(!b, "every kommune publishes a dagpleje rate in this extract");
  await openPair(page, a, b!);
  await fillHousehold(page, { pay: ["450000"], church: [false], children: ["dagpleje"] });
  const line = page.locator('[data-line="barn1-pasning"]');
  await expect(line.locator(`[data-figure="RES88:${b}:F47"]`)).toHaveText("Findes ikke i kommunen");
  await expect(line.getByTestId("line-excluded")).toContainText("Ikke med i summen");
  await expect(page.getByTestId("excluded-note")).toContainText("1 linje er ikke med i summen");
  // Total = the kommuneskat line only: grundlag for 450.000 kr. is 299.425 kr. (docs/MODEL.md steps).
  const expected = Math.round((BASE_450K * Math.abs(TAX[b!].KOM! - TAX[a].KOM!)) / 100);
  if (expected > 0) expect(num((await page.getByTestId("total-diff").textContent())!)).toBe(expected);
});

test("lunch 0 is shown as included, not as a price or as missing", async ({ page }) => {
  const b = findKommune((c) => c.F03 !== null && c.F58 === 0, "563");
  test.skip(!b, "no kommune publishes vuggestue lunch as included (0) in this extract");
  await openPair(page, "101", b!);
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  await expect(page.locator(`[data-line="barn1-pasning"] [data-figure="RES88:${b}:F58"]`)).toHaveText("Indgår i taksten");
});

test("combobox works with the keyboard and swap keeps the URL in sync", async ({ page }) => {
  await openPair(page, "101", "147");
  const a = page.getByRole("combobox", { name: "Kommune A" });
  await a.focus();
  await page.keyboard.type("aar");
  await expect(a).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(a).toHaveValue(/^Aa/);
  await page.keyboard.press("Escape");
  const chosen = await a.inputValue();
  await page.getByRole("button", { name: "Byt om" }).click();
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(chosen);
  await expect(page).toHaveURL(/\?a=147&b=\d{3}$/);
});

test("rates are shown before any input, each with its source", async ({ page }) => {
  await openPair(page, "101", "147");
  await expect(page.getByTestId("block-skat").locator('[data-figure="PSKAT:101:KOM"]')).toHaveText(pct(TAX["101"].KOM!));
  await expect(page.getByTestId("block-skat").getByTestId("source")).toHaveText(`Kilde: Danmarks Statistik, PSKAT, ${RAW.PSKAT.period}.`);
  await expect(page.getByTestId("block-2027")).toContainText("er et lovforslag, ikke en vedtaget lov");
});

test("the same kommune on both sides keeps two columns per row after an update", async ({ page }) => {
  await openPair(page, "101", "147");
  const b = page.getByRole("combobox", { name: "Kommune B" });
  await b.click();
  await b.fill("københavn");
  await page.getByRole("option", { name: "København" }).click();
  await expect(page).toHaveURL(/\?a=101&b=101$/);
  await fillHousehold(page, { pay: ["500000"], church: [false], children: ["vuggestue"] });
  for (const line of ["kommuneskat", "barn1-pasning"]) {
    await expect(page.locator(`[data-line="${line}"] .border-l-2`)).toHaveCount(2);
  }
  await expect(page.getByTestId("block-skat").locator('[data-figure="PSKAT:101:KOM"]')).toHaveCount(2);
  await expect(page.getByTestId("total")).toContainText("Samme beløb i begge kommuner");
});

test("lunch missing in one kommune: preview, row, bar and total all compare the takst only (København vs Haderslev)", async ({ page }) => {
  // Review of #1: København publishes vuggestue lunch (8.808 kr.), Haderslev (510) does not ('..'). After a refresh,
  // any such pair from the extract.
  const a = findKommune((c) => c.F03 !== null && c.F58 !== null && c.F58 > 0, "101")!;
  const b = findKommune((c) => c.F03 !== null && c.F58 === null, "510", [a]);
  test.skip(!b, "every kommune with vuggestue publishes its lunch rate in this extract");
  const gap = CARE[b!].F03! - CARE[a].F03!; // 459 kr. for København vs Haderslev in RES88 2026
  const cheaper = gap > 0 ? nameOf(a) : nameOf(b!);
  const bar = gap === 0 ? "Samme beløb (kun takst)" : `${cheaper} er ${kr(Math.abs(gap))} billigere (kun takst)`;
  await openPair(page, a, b!);

  // Empty state: the vuggestue preview row.
  const block = page.getByTestId("block-pasning");
  const row = block.locator("div.border-t").filter({ has: page.getByRole("heading", { name: /^Vuggestue/ }) });
  await expect(row.locator("[data-computed]")).toHaveText([kr(CARE[a].F03!), kr(CARE[b!].F03!)]);
  await expect(row.getByTestId("bar-text")).toHaveText(bar);
  await expect(row.locator(`[data-figure="RES88:${b}:F58"]`)).toHaveText("Ikke offentliggjort");
  await expect(row.getByTestId("line-excluded")).toHaveText(`Kun taksten sammenlignes, fordi ${nameOf(b!)} ikke offentliggør frokosttaksten.`);

  // One child: the same figures, and the total is the same takst difference.
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  const line = page.locator('[data-line="barn1-pasning"]');
  await expect(line.locator("[data-computed]")).toHaveText([kr(CARE[a].F03!), kr(CARE[b!].F03!)]);
  await expect(line.getByTestId("bar-text")).toHaveText(bar);
  await expect(page.getByTestId("total-a")).toHaveText(kr(CARE[a].F03!));
  await expect(page.getByTestId("total-b")).toHaveText(kr(CARE[b!].F03!));
  await expect(page.getByTestId("excluded-note")).toContainText(`Barn 1: kun taksten er med, fordi ${nameOf(b!)} ikke offentliggør frokosttaksten.`);
  await expect(page.getByTestId("total-parts")).toHaveText("Pasning i alt for jeres husstand. Vejledende.");
  if (gap !== 0) {
    await expect(page.getByTestId("total")).toContainText(`${cheaper} er`);
    expect(num((await page.getByTestId("total-diff").textContent())!)).toBe(Math.abs(gap));
  }
});

test("a pasted amount is read as a Danish amount or refused, never re-read as another number", async ({ page }) => {
  await openPair(page, "101", "147");
  const pay = page.getByLabel("Voksen 1: løn før skat om året");
  // Valid paste with øre and suffix: 500.000 kr., the hand-computed case 1 (339.500 kr. base).
  await pay.fill("500.000,00 kr.");
  await pay.blur();
  await expect(pay).toHaveValue("500.000");
  const k = page.locator('[data-line="kommuneskat"] [data-computed]');
  await expect(k.first()).toHaveText(kr((BASE_500K * TAX["101"].KOM!) / 100));
  await expect(page.getByTestId("kr-invalid")).toHaveCount(0);

  // Negative salary: flagged, left out, kept as typed.
  await pay.fill("-50.000");
  await pay.blur();
  await expect(pay).toHaveValue("-50.000");
  await expect(pay).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByTestId("kr-invalid")).toHaveCount(1);
  await expect(page.locator('[data-line="kommuneskat"]')).toHaveCount(0);
  await expect(page.getByTestId("kr-invalid")).toContainText("Beløbet kan ikke være negativt.");
  await expect(page.getByTestId("invalid-note")).toHaveText("Voksen 1: lønnen kan ikke læses og er ikke regnet med.");

  // Land value: an English-style amount is refused, a Danish one is used.
  const land = page.getByLabel(/Grundværdi/);
  await pay.fill("");
  await land.fill("2,000,000.00");
  await land.blur();
  await expect(land).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator('[data-line="grundskyld"]')).toHaveCount(0);
  await land.fill("2.000.000,00 kr.");
  await land.blur();
  await expect(land).toHaveValue("2.000.000");
  await expect(page.locator('[data-line="grundskyld"] [data-computed]').first()).toHaveText(kr((1_600_000 * TAX["101"].GRUND!) / 1000));
  await expect(page.getByTestId("kr-invalid")).toHaveCount(0);
  await expect(page.getByTestId("invalid-note")).toHaveCount(0);
});
