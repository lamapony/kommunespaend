import { expect, test } from "@playwright/test";
import { RAW, fillHousehold, num, openPair } from "./helpers";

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
  await expect(k.locator('[data-figure="PSKAT:101:KOM"]')).toHaveText("23,39 %");
  await expect(k.locator('[data-figure="PSKAT:147:KOM"]')).toHaveText("24,50 %");
  expect(num((await k.locator('[data-figure="PSKAT:101:KOM"]').textContent())!)).toBe(RAW.PSKAT.data["101"].KOM);
  // Hand-computed in docs/MODEL.md, case 1: 339.500 kr × 23,39 % = 79.409 kr.; × 24,50 % = 83.178 kr.
  await expect(k.locator("[data-computed]").first()).toHaveText("79.409 kr.");
  await expect(k.locator("[data-computed]").nth(1)).toHaveText("83.178 kr.");

  const lines = page.getByTestId("line");
  await expect(lines).toHaveCount(3); // kommuneskat, vuggestue (with its lunch), grundskyld
  const total = page.getByTestId("total");
  await expect(total).toContainText(/(København|Frederiksberg) er/);
  await expect(total).toContainText("billigere om året");
  // Kbh − Frb: −3.768,45 (skat) + 50.064 − 46.560 (vuggestue) + 8.808 − 8.856 (frokost) + 8.160 − 4.960 (grundskyld)
  const care = RAW.RES88.data;
  const expected = -3768.45 + (care["101"].F03! - care["147"].F03!) + (care["101"].F58! - care["147"].F58!) + 3200;
  const shown = num((await page.getByTestId("total-diff").textContent())!);
  expect(shown).toBe(Math.round(Math.abs(expected)));
});

test("a care type that does not exist ('..') says so and leaves the total", async ({ page }) => {
  // Fanø (563) has no dagpleje in RES88 2026 (F47 = '..').
  expect(RAW.RES88.data["563"].F47).toBeNull();
  await openPair(page, "101", "563");
  await fillHousehold(page, { pay: ["450000"], church: [false], children: ["dagpleje"] });
  const line = page.locator('[data-line="barn1-pasning"]');
  await expect(line.locator('[data-figure="RES88:563:F47"]')).toHaveText("Findes ikke i kommunen");
  await expect(line.getByTestId("line-excluded")).toContainText("Ikke med i summen");
  await expect(page.getByTestId("excluded-note")).toContainText("1 linje er ikke med i summen");
  // Total = the kommuneskat line only: grundlag for 450.000 kr. is 299.425 kr. (docs/MODEL.md steps).
  const expected = Math.round((299_425 * Math.abs(RAW.PSKAT.data["563"].KOM! - RAW.PSKAT.data["101"].KOM!)) / 100);
  expect(num((await page.getByTestId("total-diff").textContent())!)).toBe(expected);
});

test("lunch 0 is shown as included, not as a price or as missing", async ({ page }) => {
  expect(RAW.RES88.data["563"].F58).toBe(0);
  await openPair(page, "101", "563");
  await fillHousehold(page, { pay: [], children: ["vuggestue"] });
  await expect(page.locator('[data-line="barn1-pasning"] [data-figure="RES88:563:F58"]')).toHaveText("Indgår i taksten");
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
  await expect(page.getByTestId("block-skat").locator('[data-figure="PSKAT:101:KOM"]')).toHaveText("23,39 %");
  await expect(page.getByTestId("block-skat").getByTestId("source")).toHaveText("Kilde: Danmarks Statistik, PSKAT, 2026.");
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
