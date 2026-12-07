import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { isKommuneCode } from "../../scripts/lib/statbank.mjs";

const dir = path.resolve(__dirname, "../../data/statbank");
type Table = { table: string; period: string; updated: string; data: Record<string, Record<string, number | null>>; areas: { code: string; name: string }[] };
export const RAW: Record<string, Table> = Object.fromEntries(
  ["PSKAT", "RES88", "BOERN8", "EJDSK2"].map((t) => [t, JSON.parse(readFileSync(path.join(dir, `${t}.json`), "utf8"))]),
);
export const KOMMUNER = RAW.PSKAT.areas.filter((a) => isKommuneCode(a.code));
/** The visible source line of a block: "Kilde: Danmarks Statistik, PSKAT, 2026, opdateret 2. december 2025." */
export function sourceText(table: string, extra?: string) {
  const t = RAW[table];
  const updated = new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Copenhagen" }).format(new Date(t.updated));
  return `Kilde: Danmarks Statistik, ${table}, ${t.period}, opdateret ${updated}.${extra ? ` ${extra}` : ""}`;
}
const CLIENT = JSON.parse(readFileSync(path.resolve(__dirname, "../../public/data/kommuner.json"), "utf8")) as { kommuner: { code: string; slug: string }[] };
/** The kommune page slug the site uses for a code (from the built client data). */
export const slugOf = (code: string) => CLIENT.kommuner.find((k) => k.code === code)!.slug;
export const nameOf = (code: string) => RAW.PSKAT.areas.find((a) => a.code === code)!.name;

/** Kroner as the app renders them, with a plain space: 50064 → "50.064 kr." */
export const kr = (n: number) => `${new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 }).format(Math.round(n))} kr.`;

/** A PSKAT rate as the app renders it: 23.39 → "23,39 %" */
export const pct = (n: number) => `${new Intl.NumberFormat("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)} %`;

type Cells = Record<string, number | null>;
/**
 * A kommune code whose cells satisfy `pred`, preferring `prefer` when it still qualifies. Live-data tests pick
 * their example from the refreshed extract, so a corrected rate or a newly published cell does not break them.
 */
export function findKommune(pred: (care: Cells, tax: Cells) => boolean, prefer?: string, not: string[] = []): string | null {
  const ok = (c: string) => !not.includes(c) && pred(RAW.RES88.data[c], RAW.PSKAT.data[c]);
  if (prefer && ok(prefer)) return prefer;
  return KOMMUNER.map((k) => k.code).find(ok) ?? null;
}

/** "23,39 %" → 23.39, "50.064 kr." → 50064, "2,0" → 2 */
export const num = (s: string) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));

/**
 * Open a comparator URL and wait until React has hydrated the form. The server HTML already shows the default pair
 * and every control, so without this wait a test can tap or type before React listens and lose that input.
 */
export async function openComparator(page: Page, url = "/") {
  await page.goto(url);
  await expect(page.locator("form[data-hydrated]")).toHaveCount(1);
}

export async function openPair(page: Page, a: string, b: string) {
  await openComparator(page, `/?a=${a}&b=${b}`);
  await expect(page.getByRole("combobox", { name: "Kommune A" })).toHaveValue(nameOf(a));
  await expect(page.getByRole("combobox", { name: "Kommune B" })).toHaveValue(nameOf(b));
}

export async function fillHousehold(
  page: Page,
  { pay = ["520000", "410000"], church = [true, false], children = [] as string[], land = "" } = {},
) {
  if (pay.length === 2) await page.getByText("2 voksne", { exact: true }).click();
  for (let i = 0; i < pay.length; i++) {
    await page.getByLabel(`Voksen ${i + 1}: løn før skat om året`).fill(pay[i]);
    const box = page.getByLabel(`Voksen ${i + 1} er medlem af folkekirken`);
    if (church[i]) await box.check();
  }
  for (let i = 0; i < children.length; i++) {
    await page.getByRole("button", { name: "Tilføj barn" }).click();
    await page.getByLabel(`Barn ${i + 1}`, { exact: true }).selectOption(children[i]);
  }
  if (land) await page.getByLabel(/Grundværdi/).fill(land);
}
