// The household the reader has typed, kept in a module variable while they move between pages of the site (the
// "Sådan regner vi" links, a kommune page, back again). It lives only in this tab's memory: never in storage, a
// cookie or the URL, so a reload, a new tab or a shared link starts empty. Only the two kommune codes are in the URL.
import type { CareType } from "./model";

export type HouseholdDraft = {
  adults: 1 | 2;
  /** Exactly as typed, so a half-typed or unreadable amount comes back the same and is flagged the same. */
  incomes: string[];
  church: boolean[];
  advanced: boolean;
  children: CareType[];
  land: string;
  /** Per kroner field (income 1, income 2, land): left or pasted into, so bad input is flagged. */
  touched: boolean[];
};

let draft: HouseholdDraft | null = null;

export function recallHousehold(): HouseholdDraft | null {
  return draft;
}

export function rememberHousehold(d: HouseholdDraft): void {
  draft = d;
}
