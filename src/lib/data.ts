// Typed access to public/data/kommuner.json (built by scripts/build-client-data.mjs from data/statbank).
import raw from "../../public/data/kommuner.json";
import { RULES_YEAR } from "./constants";

export type Cell = number | null;
export type TaxCode = "KOM" | "KIRKE" | "GRUND";
export type CareCode = "F47" | "F03" | "F50" | "F55" | "F58" | "F59";
export type RatioCode = "1" | "2" | "3";
export type TableId = "PSKAT" | "RES88" | "BOERN8" | "EJDSK2";

export type Area = {
  code: string;
  name: string;
  slug: string;
  tax: Record<TaxCode, Cell>;
  care: Record<CareCode, Cell>;
  ratio: Record<RatioCode, Cell>;
};

export type Source = {
  table: TableId;
  title: string;
  period: string;
  updated: string;
  fetchedAt: string;
  url: string;
  unit: string;
  series: Record<string, string>;
};

export type ClientData = {
  sample: boolean;
  generatedFrom: string;
  licence: { name: string; url: string; terms: string; attribution: string };
  sources: Record<TableId, Source>;
  national: Area;
  kommuner: Area[];
};

export const DATA = raw as unknown as ClientData;

// Explicit tax-year guard: the deductions in constants.ts are for RULES_YEAR. Never compute PSKAT rates for
// another year with them. This fails the build (and dev) loudly instead of silently mixing years.
if (DATA.sources.PSKAT.period !== String(RULES_YEAR)) {
  throw new Error(
    `PSKAT data is for ${DATA.sources.PSKAT.period}, but the tax constants in src/lib/constants.ts are for ${RULES_YEAR}. ` +
      "Re-verify every constant for the new year, update its value and year, then bump RULES_YEAR.",
  );
}
export const KOMMUNER = DATA.kommuner;
export const NATIONAL = DATA.national;
export const SOURCES = DATA.sources;

export const byCode = (code: string | null | undefined): Area | undefined => KOMMUNER.find((k) => k.code === code);
export const bySlug = (slug: string): Area | undefined => KOMMUNER.find((k) => k.slug === slug);

/**
 * The newest date Danmarks Statistik updated any of the tables (YYYY-MM-DD). Every page shows figures from these
 * tables, so this is the date the page content last changed: the sitemap's lastmod. A table without a readable date
 * is skipped; with none at all there is no date (never a made-up one).
 */
export function latestUpdate(sources: Record<string, Pick<Source, "updated">>): string | undefined {
  const dates = Object.values(sources)
    .map((s) => /^(\d{4}-\d{2}-\d{2})/.exec(s.updated ?? "")?.[1])
    .filter((d): d is string => !!d)
    .sort();
  return dates.at(-1);
}
