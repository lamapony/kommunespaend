// Pure helpers for the StatBank pipeline. No network here, so the parser is unit-tested (tests/unit/statbank.test.ts).

export const API = "https://api.statbank.dk/v1";
export const LICENCE = {
  name: "CC BY 4.0",
  url: "https://creativecommons.org/licenses/by/4.0/",
  terms: "https://www.dst.dk/da/Statistik/hjaelp-til-statistikbanken/api",
  attribution: "Kilde: Danmarks Statistik",
};

/** The four tables. `area` is the area variable, `series` the variable that splits rates or care types. */
export const TABLES = [
  { id: "PSKAT", area: "OMRÅDE", series: "SKATPCT", note: "kommuneskat, kirkeskat, grundskyldspromille" },
  { id: "RES88", area: "OMRÅDE", series: "INSTITUTION", note: "årstakster i børnepasning pr. 1. januar" },
  { id: "BOERN8", area: "KOMMUNEDK", series: "PASKAT", note: "normeringer (børn pr. voksen)" },
  { id: "EJDSK2", area: "OMRÅDE", series: "SKATPRO", note: "ejendomsskattepromiller" },
];

/** True for a DST kommune code: three digits, not Hele landet (000) and not a region (081-085). */
export function isKommuneCode(code) {
  return /^\d{3}$/.test(code) && code !== "000" && !/^08[1-5]$/.test(code);
}

/**
 * Parse one CSV cell exactly as published. `..` (and an empty cell) is missing and becomes null.
 * A published 0 stays 0: on RES88 lunch series it means "lunch is inside the ordinary rate",
 * and BOERN8 publishes 0,0 for some kommuner. DST's `suppressedDataValue` ("0") only applies to
 * the BULK/SDMX streaming formats, so it must not be used to blank zeros here.
 * Danish CSV uses a decimal comma.
 */
export function parseCell(raw) {
  const s = String(raw ?? "").trim();
  if (s === "" || s === ".." || s === "..." || s === "-") return null;
  // StatBank CSV has no thousands separator; the only separator is the decimal comma.
  const n = Number(s.replace(",", "."));
  if (!Number.isFinite(n)) throw new Error(`Unparseable StatBank cell: ${JSON.stringify(raw)}`);
  return n;
}

/**
 * Parse a StatBank CSV extract (valuePresentation=Code, semicolon separated, optional UTF-8 BOM)
 * into data[area][series] = number | null. Malformed rows and duplicate cells are rejected,
 * so a broken extract cannot silently manufacture missing values or overwrite published ones.
 * @param {string} csv
 * @param {{ area: string, series: string }} vars
 * @returns {{ data: Record<string, Record<string, number | null>>, stats: { cells: number, present: number, missing: number } }}
 */
export function parseCsv(csv, { area, series }) {
  const text = csv.replace(/^\uFEFF/, "").trim();
  const [header, ...rows] = text.split(/\r?\n/);
  const cols = header.split(";").map((c) => c.trim());
  const iArea = cols.indexOf(area.toUpperCase());
  const iSeries = cols.indexOf(series.toUpperCase());
  const iVal = cols.indexOf("INDHOLD");
  if ([iArea, iSeries, iVal].includes(-1)) throw new Error(`Unexpected CSV header: ${header}`);
  /** @type {Record<string, Record<string, number | null>>} */
  const data = {};
  let present = 0;
  let missing = 0;
  for (const [index, line] of rows.entries()) {
    const c = line.split(";");
    const areaCode = c[iArea]?.trim();
    const seriesCode = c[iSeries]?.trim();
    if (c.length !== cols.length || !areaCode || !seriesCode) {
      throw new Error(`Invalid CSV row ${index + 2}: expected ${cols.length} columns and non-empty area and series codes`);
    }
    if (Object.hasOwn(data[areaCode] ?? {}, seriesCode)) {
      throw new Error(`Duplicate CSV cell at row ${index + 2}: ${areaCode} ${seriesCode}`);
    }
    const value = parseCell(c[iVal]);
    if (value === null) missing++;
    else present++;
    (data[areaCode] ??= {})[seriesCode] = value;
  }
  return { data, stats: { cells: rows.length, present, missing } };
}

/** Body for POST /v1/data. All areas, all series, one period. */
export function dataRequest(t, period) {
  return {
    table: t.id,
    format: "CSV",
    lang: "da",
    valuePresentation: "Code",
    variables: [
      { code: t.area, values: ["*"] },
      { code: t.series, values: ["*"] },
      { code: "Tid", values: [period] },
    ],
  };
}

/** Latest period and labels from a TABLEINFO response. */
export function describe(info, t) {
  const v = (id) => {
    const found = info.variables.find((x) => x.id === id);
    if (!found) throw new Error(`${t.id}: variable ${id} not in tableinfo (${info.variables.map((x) => x.id)})`);
    return found;
  };
  const time = v("Tid");
  return {
    period: time.values.at(-1).id,
    areas: v(t.area).values.map((x) => ({ code: x.id, name: x.text })),
    series: v(t.series).values.map((x) => ({ code: x.id, label: x.text })),
  };
}
