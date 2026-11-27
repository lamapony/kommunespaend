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

export type ParsedKr = { kind: "empty" } | { kind: "ok"; value: number } | { kind: "invalid" };

const KR_SUFFIX = /\s*(kr\.?|dkk)\s*$/i;
// "kr. 480.000" and "DKK 480.000": the currency in front, as on payslips, contracts and job ads.
const KR_PREFIX = /^\s*(kr\.?|dkk)\s*/i;
// Whole kroner: plain digits, or groups of three split by "." or by a (narrow) space. Then optional øre: ",d", ",dd",
// or the Danish whole-kroner mark ",-" (also ",--", and the dash a phone's smart punctuation makes of "--").
const KR_AMOUNT = /^(\d+|\d{1,3}(\.\d{3})+|\d{1,3}([ \u00a0\u202f]\d{3})+)(,\d{1,2}|,-{1,2}|,[\u2013\u2014])?$/;
const WHOLE_KR_MARK = /,(-{1,2}|[\u2013\u2014])$/;
// Millions, as a home price or a grundværdi is often written: "1,5 mio.", "2 mio. kr.", "1,25 millioner". At most two
// decimals, so "500,000" (an English-style 500.000) never turns into 500 mio. on the way to "500,000 mio.".
const KR_MIO = /^(\d{1,3})(?:,(\d{1,2}))?\s*(?:mio\.?|millioner|million)$/i;
/** Above this a typed amount is almost surely a slip (and float precision starts to matter). */
const KR_MAX = 1_000_000_000;

/**
 * Parse what a person types or pastes into a kroner field, as a Danish amount: "500000", "500.000", "500 000",
 * "500.000,00 kr.", "500.000,-", "kr. 500.000,-" → 500000, and "1,5 mio." → 1500000. The whole input must be an
 * amount; anything else is invalid, never re-read as a different number ("-50.000", "500,000.00", "5OO.000", "1.5",
 * "1.5 mio."). Empty or blank → empty.
 */
export function parseKrInput(input: string): ParsedKr {
  const t = input.trim().replace(KR_SUFFIX, "").replace(KR_PREFIX, "").trim();
  if (!t) return input.trim() ? { kind: "invalid" } : { kind: "empty" };
  const mio = KR_MIO.exec(t);
  if (mio) return { kind: "ok", value: Number(mio[1]) * 1_000_000 + Number((mio[2] ?? "").padEnd(2, "0")) * 10_000 };
  if (!KR_AMOUNT.test(t)) return { kind: "invalid" };
  const value = Number(t.replace(WHOLE_KR_MARK, "").replace(/[.\s\u00a0\u202f]/g, "").replace(",", "."));
  return Number.isFinite(value) && value <= KR_MAX ? { kind: "ok", value } : { kind: "invalid" };
}

/** Every tail of the million words: "mio", "io", "o", "millioner", "illioner", ... */
const MIO_RESTS = ["mio", "millioner"].flatMap((w) => Array.from({ length: w.length }, (_, k) => w.slice(k)));

/** True when typing more characters could still turn the text into a valid amount ("500.0" → "500.000"). */
function canComplete(input: string): boolean {
  // Endings that finish a valid amount or suffix: "500.0"+"00", "500 k"+"r.", "500 D"+"KK", "500 DK"+"K". With a
  // digit after them they also finish a currency typed in front: "k"+"r"+"4", "DK"+"K"+"4", "kr. "+"4".
  // A million word on its way: "1,5 m"+"io", "1,5 mill"+"ioner".
  const endings = ["0", "00", "000", "r", "r.", "k", "kk", ...MIO_RESTS];
  return endings.some((more) => parseKrInput(input + more).kind === "ok" || parseKrInput(`${input}${more} 0`).kind === "ok");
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
/** The same published 0 in a narrow comparison column (two kommuner side by side on a phone). */
export const LUNCH_INCLUDED_SHORT = "inkl. frokost";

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
