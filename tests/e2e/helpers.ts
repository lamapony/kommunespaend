import { expect, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";

const dir = path.resolve(__dirname, "../../data/statbank");
type Table = { table: string; period: string; data: Record<string, Record<string, number | null>>; areas: { code: string; name: string }[] };
export const RAW: Record<string, Table> = Object.fromEntries(
  ["PSKAT", "RES88", "BOERN8", "EJDSK2"].map((t) => [t, JSON.parse(readFileSync(path.join(dir, `${t}.json`), "utf8"))]),
);
export const KOMMUNER = RAW.PSKAT.areas.filter((a) => /^\d{3}$/.test(a.code) && a.code !== "000" && !/^08[1-5]$/.test(a.code));
export const nameOf = (code: string) => RAW.PSKAT.areas.find((a) => a.code === code)!.name;

/** "23,39 %" → 23.39, "50.064 kr." → 50064, "2,0" → 2 */
export const num = (s: string) => Number(s.replace(/[^\d,]/g, "").replace(",", "."));

export async function openPair(page: Page, a: string, b: string) {
  await page.goto(`/?a=${a}&b=${b}`);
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
