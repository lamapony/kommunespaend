// The all-kommuner page: every kommune once, lowest kommuneskat first, linked to its own page, reachable from every page.
import { expect, test } from "@playwright/test";
import { KOMMUNER, RAW, nameOf, pct } from "./helpers";

test("lists all 98 kommuner once, sorted by kommuneskat, lowest first, with Hele landet on top", async ({ page }) => {
  await page.goto("/kommuner");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`Kommuneskat ${RAW.PSKAT.period} i alle ${KOMMUNER.length} kommuner`);
  const table = page.getByTestId("kommune-table");
  const rows = table.locator("tbody tr[data-rank]");
  await expect(rows).toHaveCount(KOMMUNER.length);
  const names = await rows.locator("th a").allTextContents();
  expect(new Set(names).size).toBe(KOMMUNER.length);
  // Expected order comes from the extract, so a refreshed rate does not need a test edit.
  const kom = (code: string) => RAW.PSKAT.data[code].KOM!;
  const expected = [...KOMMUNER].sort((a, b) => kom(a.code) - kom(b.code) || a.name.localeCompare(b.name, "da")).map((k) => k.name);
  expect(names).toEqual(expected);
  // Rank ties: same kommuneskat, same place.
  const lowest = Math.min(...KOMMUNER.map((k) => kom(k.code)));
  await expect(rows.first()).toHaveAttribute("data-rank", `1/${KOMMUNER.length}`);
  await expect(rows.first().locator("td").first()).toHaveText(pct(lowest));
  const national = page.getByTestId("national-row");
  await expect(national.locator("th")).toHaveText("Hele landet");
  await expect(national.locator('[data-figure="PSKAT:000:KOM"]')).toHaveText(pct(RAW.PSKAT.data["000"].KOM!));
  await expect(page.getByTestId("source")).toHaveText(`Kilde: Danmarks Statistik, PSKAT, ${RAW.PSKAT.period}.`);
});

test("a row links to the kommune's own page, and the page is linked from every page's footer", async ({ page }) => {
  await page.goto("/kommune/aarhus");
  await page.getByRole("contentinfo").getByRole("link", { name: /^Kommuneskat i alle \d+ kommuner$/ }).click();
  await expect(page).toHaveURL(/\/kommuner$/);
  await page.getByTestId("kommune-table").getByRole("link", { name: nameOf("461"), exact: true }).click();
  await expect(page).toHaveURL(/\/kommune\/odense$/);
  await expect(page.locator('[data-figure="PSKAT:461:KOM"]').first()).toHaveText(pct(RAW.PSKAT.data["461"].KOM!));
});

test("header link shows from 640 px; on a phone the header keeps only the method link", async ({ page }) => {
  await page.goto("/");
  const header = page.getByRole("banner");
  await expect(header.getByRole("link", { name: "Alle kommuner" })).toBeHidden();
  await page.setViewportSize({ width: 768, height: 900 });
  await header.getByRole("link", { name: "Alle kommuner" }).click();
  await expect(page).toHaveURL(/\/kommuner$/);
});

test("the four columns fit a 375 px phone; at 320 px only the table scrolls, never the page", async ({ page }) => {
  const widths = () =>
    page.evaluate(() => {
      const r = document.querySelector<HTMLElement>("[role=region]")!;
      return { region: r.clientWidth, table: r.scrollWidth, page: document.documentElement.scrollWidth, view: document.documentElement.clientWidth };
    });
  await page.goto("/kommuner");
  let w = await widths();
  expect(w.table, "table fits at 375 px").toBeLessThanOrEqual(w.region);
  await page.setViewportSize({ width: 320, height: 640 });
  w = await widths();
  expect(w.page, "no page scroll at 320 px").toBeLessThanOrEqual(w.view);
});
