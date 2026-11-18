// Danish number formatting. Published cells keep their published precision (PSKAT 2 decimals, BOERN8 1 decimal).
const int = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const one = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const kr = (n: number) => `${int.format(Math.round(n))} kr.`;
export const pct = (n: number) => `${two.format(n)} %`;
export const promille = (n: number) => `${two.format(n)} ‰`;
export const ratio = (n: number) => one.format(n);
export const year = (iso: string) => iso.slice(0, 4);

/** "2025-12-02T08:00:00" → "2. december 2025" */
export function dateDa(iso: string) {
  return new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Copenhagen" }).format(
    new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso),
  );
}

/** Parse what a person types into a kroner field: "500.000", "500 000", "500000 kr" → 500000. Empty → null. */
export function parseKr(input: string): number | null {
  const digits = input.replace(/[^\d]/g, "");
  if (!digits) return null;
  const n = Number(digits);
  return Number.isFinite(n) ? n : null;
}

export const MISSING_CARE = "Findes ikke i kommunen";
export const NOT_PUBLISHED = "Ikke offentliggjort";
export const LUNCH_INCLUDED = "Indgår i taksten";

/** Show what was typed with Danish thousand separators ("520000" → "520.000"). Empty stays empty. */
export function groupKr(input: string): string {
  const n = parseKr(input);
  return n === null ? "" : int.format(n);
}
