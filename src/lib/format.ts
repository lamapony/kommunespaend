// Danish number formatting. Published cells keep their published precision (PSKAT 2 decimals, BOERN8 1 decimal).
const int = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 0 });
const two = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const one = new Intl.NumberFormat("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const kr = (n: number) => `${int.format(Math.round(n))} kr.`;
export const pct = (n: number) => `${two.format(n)} %`;
export const promille = (n: number) => `${two.format(n)} ‰`;
export const ratio = (n: number) => one.format(n);
export const year = (iso: string) => iso.slice(0, 4);

/**
 * A yearly kroner amount as a monthly average, from the whole kroner shown on screen (so 12 × the month never
 * drifts from the yearly figure by more than rounding). RES88 takster are yearly and the table does not say how a
 * kommune splits them into payments, so the copy says "i snit": the year divided by 12, not a bill.
 */
export function monthlyText(yearly: number) {
  const month = Math.round(Math.round(Math.abs(yearly)) / 12);
  return month >= 1 ? `Det er i snit ${kr(month)} om måneden.` : "Det er under 1 kr. om måneden.";
}

/** "2025-12-02T08:00:00" → "2. december 2025" */
export function dateDa(iso: string) {
  return new Intl.DateTimeFormat("da-DK", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Copenhagen" }).format(
    new Date(iso.length === 10 ? `${iso}T12:00:00Z` : iso),
  );
}

export type ParsedKr = { kind: "empty" } | { kind: "ok"; value: number } | { kind: "invalid" };

const KR_SUFFIX = /\s*(kr\.?|dkk)\s*$/i;
// Whole kroner: plain digits, or groups of three split by "." or by a (narrow) space. Optional ",d" or ",dd" øre.
const KR_AMOUNT = /^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}([ \u00a0\u202f]\d{3})+)(,\d{1,2})?$/;
/** Above this a typed amount is almost surely a slip (and float precision starts to matter). */
const KR_MAX = 1_000_000_000;

/**
 * Parse what a person types or pastes into a kroner field, as a Danish amount: "500000", "500.000", "500 000",
 * "500.000,00 kr." → 500000. The whole input must be an amount; anything else is invalid, never re-read as a
 * different number ("-50.000", "500,000.00", "5OO.000", "1.5"). Empty or blank → empty.
 */
export function parseKrInput(input: string): ParsedKr {
  const t = input.trim().replace(KR_SUFFIX, "").trim();
  if (!t) return input.trim() ? { kind: "invalid" } : { kind: "empty" };
  if (!KR_AMOUNT.test(t)) return { kind: "invalid" };
  const value = Number(t.replace(/[.\s\u00a0\u202f]/g, "").replace(",", "."));
  return Number.isFinite(value) && value <= KR_MAX ? { kind: "ok", value } : { kind: "invalid" };
}

/** True when typing more characters could still turn the text into a valid amount ("500.0" → "500.000"). */
function canComplete(input: string): boolean {
  // Endings that finish a valid amount or suffix: "500.0"+"00", "500 k"+"r.", "500 D"+"KK", "500 DK"+"K".
  return ["0", "00", "000", "r", "r.", "k", "kk"].some((more) => parseKrInput(input + more).kind === "ok");
}

/**
 * Should the field show its "not an amount" message? At once when the text can never become valid ("-50.000",
 * "500,000"), so the message appears while typing and not on blur (a blur-time message shifts the layout under the
 * next tap). A half-typed amount is only flagged once the field has been left (`touched`).
 */
export function krInvalidShown(input: string, touched: boolean): boolean {
  if (parseKrInput(input).kind !== "invalid") return false;
  return touched || !canComplete(input);
}

/** The amount to calculate with: a number only when the whole input is a valid amount. Empty or invalid → null. */
export function parseKr(input: string): number | null {
  const p = parseKrInput(input);
  return p.kind === "ok" ? p.value : null;
}

export const MISSING_CARE = "Findes ikke i kommunen";
export const NOT_PUBLISHED = "Ikke offentliggjort";
export const LUNCH_INCLUDED = "Indgår i taksten";

const upToTwo = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 2 });

/**
 * Show a valid amount with Danish thousand separators ("520000" → "520.000", "500000,5" → "500.000,5").
 * Empty stays empty. Invalid input is returned unchanged, so the person can see and fix what they typed.
 */
export function groupKr(input: string): string {
  const p = parseKrInput(input);
  if (p.kind === "empty") return "";
  if (p.kind === "invalid") return input;
  return upToTwo.format(p.value);
}
