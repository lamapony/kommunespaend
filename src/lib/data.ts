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

// The kommune's own name for itself, for page headings and descriptions. Danmarks Statistik's area name plus
// " Kommune" is right for 96 kommuner ("Aarhus Kommune", "Nordfyns Kommune"), but not for these two. Checked on the
// kommuners own sites on 2026-11-23: kk.dk ("Københavns Kommune"), brk.dk ("Bornholms Regionskommune").
const OFFICIAL_NAMES: Record<string, string> = {
  "101": "Københavns Kommune",
  "400": "Bornholms Regionskommune",
};

/** "Aarhus Kommune", "Københavns Kommune", "Bornholms Regionskommune". DST's short name (`name`) stays everywhere else. */
export const officialName = (k: Pick<Area, "code" | "name">): string => OFFICIAL_NAMES[k.code] ?? `${k.name} Kommune`;
