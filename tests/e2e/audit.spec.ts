// Data honesty audit: for 30 pseudo-random kommune pairs (plus pairs with known '..' and lunch-0 cells), every
// published figure rendered on the comparator equals the raw cell in data/statbank (not the built client file),
// every block carries the right table and year in its source line, missing cells say so, and every computed
// kroner amount matches an independent recomputation from the raw rates.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { KOMMUNER, RAW, fillHousehold, nameOf, num, openPair } from "./helpers";

const SLUGS: { code: string; slug: string }[] = JSON.parse(readFileSync(path.resolve(__dirname, "../../public/data/kommuner.json"), "utf8")).kommuner;

let seed = 20261118;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32);
const pick = () => KOMMUNER[Math.floor(rnd() * KOMMUNER.length)].code;
const pairs: [string, string][] = [
  ["101", "147"],
  ["101", "563"], // Fanø: dagpleje '..', lunch 0
  ["741", "217"], // Samsø: vuggestue '..'; Helsingør: dagpleje '..'
  ["510", "390"], // Haderslev: dagpleje and both lunch series '..'
  ["101", "510"], // review of #1: København lunch published, Haderslev lunch '..' (only the takst is compared)
  ["563", "510"], // review of #2: Fanø lunch included (0), Haderslev lunch '..' (the child is not compared)
];
while (pairs.length < 30) {
  const a = pick();
  const b = pick();
  if (a !== b) pairs.push([a, b]);
}

const MISSING_TEXTS = ["Findes ikke i kommunen", "Ikke offentliggjort"];
const BLOCK_TABLE: Record<string, string> = { "block-skat": "PSKAT", "block-pasning": "RES88", "block-grundskyld": "PSKAT", "block-normering": "BOERN8" };

/** Every [data-figure] on the page equals data/statbank; returns [checked, missing]. */
async function auditFigures(page: Page, allowedAreas: string[], label: string) {
  const figs = await page.locator("[data-figure]").evaluateAll((els) =>
    els.map((e) => ({
      key: e.getAttribute("data-figure")!,
      text: (e.textContent ?? "").trim(),
      missing: e.hasAttribute("data-missing"),
      block: e.closest("[data-testid^='block-']")?.getAttribute("data-testid") ?? null,
      source: e.closest("[data-testid^='block-']")?.querySelector("[data-testid='source']")?.textContent?.trim() ?? null,
    })),
  );
  let checked = 0;
  let missing = 0;
  for (const f of figs) {
    const [table, area, series] = f.key.split(":");
    const raw = RAW[table].data[area][series];
    const where = `${label} ${f.key}`;
    expect(allowedAreas, where).toContain(area);
    expect(f.block, `${where}: inside a block`).not.toBeNull();
    expect(BLOCK_TABLE[f.block!] ?? table, `${where}: block/table`).toBe(table);
    expect(f.source, `${where}: source line`).toBe(
      f.block === "block-grundskyld"
        ? `Kilde: Danmarks Statistik, ${table}, ${RAW[table].period}. Samme promille som EJDSK2.`
        : f.block === "block-normering" && f.source?.includes("Opgjort")
          ? `Kilde: Danmarks Statistik, ${table}, ${RAW[table].period}. Opgjort i den kommune, hvor institutionen ligger.`
          : `Kilde: Danmarks Statistik, ${table}, ${RAW[table].period}.`,
    );
    if (raw === null) {
      expect(f.missing, `${where}: marked missing`).toBe(true);
      expect(MISSING_TEXTS, `${where}: missing text`).toContain(f.text);
      missing++;
    } else if (raw === 0 && (series === "F58" || series === "F59")) {
      expect(f.text, where).toBe("Indgår i taksten");
      checked++;
    } else {
      expect(f.missing, where).toBe(false);
      expect(num(f.text), `${where}: "${f.text}"`).toBe(raw);
      checked++;
    }
  }
  return [checked, missing];
}

// Independent recomputation of the municipal tax base for the audit household (2026 rules, see docs/MODEL.md).
const base = (g: number) => {
  const bf = Math.min(g * 0.1275, 63300);
  const jf = Math.min(Math.max(0, g - 235200) * 0.045, 3100);
  return Math.max(0, g * 0.92 - bf - jf - 54100);
};
const PAY = [520000, 410000];
const LAND = 1800000;
const kr = (n: number) => `${Math.round(n).toLocaleString("da-DK")} kr.`.replace(/ /g, " ");

test("30 kommune pairs: every rendered figure equals data/statbank and carries its source", async ({ page }) => {
  test.setTimeout(240_000);
  let checked = 0;
  let missing = 0;
  for (const [a, b] of pairs) {
    const label = `${a}/${b}`;
    await openPair(page, a, b);
    await fillHousehold(page, { pay: PAY.map(String), church: [true, false], children: ["dagpleje", "vuggestue", "boernehave", "sfo"], land: String(LAND) });
    const [c, m] = await auditFigures(page, [a, b], label);
    checked += c;
    missing += m;

    // Computed kroner: kommuneskat, kirkeskat, grundskyld from raw rates.
    const sumBase = base(PAY[0]) + base(PAY[1]);
    for (const [line, series, b2, div] of [
      ["kommuneskat", "KOM", sumBase, 100],
      ["kirkeskat", "KIRKE", base(PAY[0]), 100],
      ["grundskyld", "GRUND", LAND * 0.8, 1000],
    ] as const) {
      const shown = await page.locator(`[data-line="${line}"] [data-computed]`).allTextContents();
      const expected = [a, b].map((code) => kr((b2 * RAW.PSKAT.data[code][series]!) / div));
      expect(shown.map((s) => s.replace(/ /g, " ")), `${label} ${line}`).toEqual(expected);
    }
    // Care rows with a separate lunch rate: the main figure is takst + frokost when both kommuner publish the
    // lunch rate, and the takst alone on BOTH sides when one does not. The bar states the difference of the two
    // main figures, so the row adds up to its sentence. Lunch included (0) opposite '..' is not compared at all:
    // both takster are shown as published, with no bar.
    for (const [line, care, lunch] of [["barn2-pasning", "F03", "F58"], ["barn3-pasning", "F50", "F59"]] as const) {
      const d = RAW.RES88.data;
      const lunchBoth = d[a][lunch] !== null && d[b][lunch] !== null;
      const unlike = (d[a][lunch] === 0 && d[b][lunch] === null) || (d[a][lunch] === null && d[b][lunch] === 0);
      const compared = d[a][care] !== null && d[b][care] !== null && !unlike;
      const amount = (c: string) => d[c][care]! + (compared ? (lunchBoth ? d[c][lunch]! : 0) : (d[c][lunch] ?? 0));
      const shown = (await page.locator(`[data-line="${line}"] [data-computed]`).allTextContents()).map((x) => x.replace(/\u00a0/g, " "));
      const expected = [a, b].filter((c) => d[c][care] !== null).map((c) => kr(amount(c)));
      expect(shown, `${label} ${line}`).toEqual(expected);
      if (compared) {
        const gap = amount(a) - amount(b);
        const bar = await page.locator(`[data-line="${line}"] [data-testid="bar-text"]`).textContent();
        const who = gap < 0 ? nameOf(a) : nameOf(b);
        const want = (Math.round(gap) === 0 ? "Samme beløb" : `${who} er ${kr(Math.abs(gap))} billigere`) + (lunchBoth ? "" : " (kun takst)");
        expect(bar?.replace(/\u00a0/g, " "), `${label} ${line} bar`).toBe(want);
      } else {
        await expect(page.locator(`[data-line="${line}"] [data-testid="bar-text"]`), `${label} ${line} no bar`).toHaveCount(0);
      }
    }
    // One bar scale for every selected row (tax, care with lunch, land): each bar's share of half the track equals
    // its stated amount over the largest stated amount (review of #2: care rows were scaled from single lines).
    const bars = await page.locator('[data-testid="line"]').evaluateAll((rows) =>
      rows.flatMap((r) => {
        const text = r.querySelector('[data-testid="bar-text"]')?.textContent ?? "";
        const bar = r.querySelector('[data-testid="bar"]')?.getBoundingClientRect();
        const track = r.querySelector('[data-testid="bar-track"]')?.getBoundingClientRect();
        const m = text.match(/er ([\d.]+)\s*kr\./);
        return m && bar && track ? [{ amount: Number(m[1].replace(/\./g, "")), share: bar.width / (track.width / 2) }] : [];
      }),
    );
    const top = Math.max(1, ...bars.map((x) => x.amount));
    for (const x of bars) expect(Math.abs(x.share - x.amount / top), `${label} bar for ${x.amount} of ${top}`).toBeLessThan(0.02);
    // Every '..' care line is flagged and excluded.
    const excluded = await page.getByTestId("line-excluded").count();
    const careMissing = (["F47", "F03", "F50", "F55"] as const).filter((s) => RAW.RES88.data[a][s] === null || RAW.RES88.data[b][s] === null).length;
    expect(excluded, `${label} excluded lines`).toBeGreaterThanOrEqual(careMissing);
    if (excluded > 0) await expect(page.getByTestId("excluded-note"), label).toBeVisible();
  }
  console.log(`Audit: ${pairs.length} pairs, ${checked} figures equal data/statbank, ${missing} cells correctly shown as missing, 0 mismatches.`);
  expect(checked).toBeGreaterThan(pairs.length * 15);
  expect(missing).toBeGreaterThan(0);
});

test("kommune pages: every figure equals data/statbank (kommune and Hele landet)", async ({ page }) => {
  let checked = 0;
  for (const code of ["101", "563", "741", "510", pick(), pick()]) {
    const slug = SLUGS.find((k) => k.code === code)!.slug;
    await page.goto(`/kommune/${slug}`);
    const [c] = await auditFigures(page, [code, "000"], slug);
    checked += c;
    // The rate gap in kroner, recomputed from the raw rates: procentpoint on 100.000 kr. taxed income, promillepoint
    // on 80 % of 1.000.000 kr. grundværdi. A gap that rounds to 0 kr. gets no sentence.
    for (const [s, per] of [["KOM", 1000], ["KIRKE", 1000], ["GRUND", 800]] as const) {
      const v = RAW.PSKAT.data[code][s];
      const n = RAW.PSKAT.data["000"][s];
      const gap = page.locator(`[data-gap="PSKAT:${code}:${s}"]`);
      const x = v === null || n === null ? 0 : (v - n) * per;
      if (Math.round(Math.abs(x)) === 0) {
        await expect(gap, `${slug} ${s}`).toHaveCount(0);
        continue;
      }
      const t = (await gap.textContent())!.replace(/\u00a0/g, " ");
      expect(t.startsWith(`${kr(Math.abs(x))} ${x < 0 ? "billigere" : "dyrere"} om året pr. `), `${slug} ${s}: ${t}`).toBe(true);
      checked++;
    }
  }
  expect(checked).toBeGreaterThan(60);
});
