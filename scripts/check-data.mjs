#!/usr/bin/env node
// Sanity checks for the committed StatBank extracts. Run with: npm run data:check
// Fails loudly (non-zero exit) if a table lost kommuner, a rate left its sane range, PSKAT and EJDSK2 disagree
// on the land-tax promille, or missing cells were not preserved as missing.
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { isKommuneCode } from "./lib/statbank.mjs";

const root = new URL("../data/", import.meta.url);
const manifest = JSON.parse(await readFile(new URL("manifest.json", root), "utf8"));
const load = async (file) => JSON.parse(await readFile(new URL(file, root), "utf8"));

assert.equal(manifest.licence?.name, "CC BY 4.0", "manifest licence");
assert.deepEqual(manifest.sources.map((s) => s.table).sort(), ["BOERN8", "EJDSK2", "PSKAT", "RES88"], "manifest lists the four tables");

const tables = {};
for (const s of manifest.sources) {
  const t = await load(s.file);
  tables[s.table] = t;
  assert.equal(t.table, s.table, `${s.file}: table id`);
  assert.match(t.period, /^\d{4}$/, `${t.table}: period`);
  assert.equal(t.period, s.period, `${t.table}: manifest period`);
  assert.equal(t.updated, s.updated, `${t.table}: manifest updated`);
  assert.ok(Date.parse(t.updated), `${t.table}: updated is a date`);
  assert.ok(Date.parse(t.fetchedAt), `${t.table}: fetchedAt is a date`);
  assert.equal(s.sample, false, `${t.table}: not sample data`);
  assert.ok(s.url.startsWith("https://www.statistikbanken.dk/"), `${t.table}: source url`);

  // Missing cells are preserved: the null count in the file equals what the fetch counted as '..'.
  let nulls = 0;
  let cells = 0;
  for (const a of t.areas) for (const se of t.series) {
    const v = t.data[a.code]?.[se.code];
    assert.ok(v === null || typeof v === "number", `${t.table} ${a.code} ${se.code}: number or null, got ${v}`);
    cells++;
    if (v === null) nulls++;
  }
  assert.equal(cells, t.stats.cells, `${t.table}: cell count`);
  assert.equal(nulls, t.stats.missing, `${t.table}: missing count`);
  assert.equal(nulls, s.missing, `${t.table}: manifest missing count`);
  assert.ok(t.data["000"], `${t.table}: Hele landet (000) present`);
}

// Tax year: the deductions in src/lib/constants.ts are verified for one income year (RULES_YEAR). New PSKAT rates
// for another year must not silently run on those deductions; stop here with what to do instead.
const constantsSrc = await readFile(new URL("../src/lib/constants.ts", import.meta.url), "utf8");
const rulesYear = constantsSrc.match(/export const RULES_YEAR = (\d{4});/)?.[1];
assert.ok(rulesYear, "src/lib/constants.ts: RULES_YEAR not found");
const constantYears = [...constantsSrc.matchAll(/^\s*year: (\d{4}),/gm)].map((m) => m[1]);
assert.ok(constantYears.length > 0 && constantYears.every((y) => y === rulesYear), `src/lib/constants.ts: every constant's year must equal RULES_YEAR ${rulesYear}, got ${constantYears}`);
assert.equal(
  tables.PSKAT.period,
  rulesYear,
  `PSKAT is now ${tables.PSKAT.period}, but the tax constants in src/lib/constants.ts are for ${rulesYear}. ` +
    "Re-verify every constant (am-bidrag, fradrag, personfradrag) for the new year, update value and year, then bump RULES_YEAR.",
);

// 98 kommuner, same codes and names in every table.
const kommuner = (t) => t.areas.filter((a) => isKommuneCode(a.code));
const ref = kommuner(tables.PSKAT);
assert.equal(ref.length, 98, "PSKAT: 98 kommuner");
for (const t of Object.values(tables)) {
  const k = kommuner(t);
  assert.equal(k.length, 98, `${t.table}: 98 kommuner`);
  assert.deepEqual(k.map((a) => `${a.code} ${a.name}`).sort(), ref.map((a) => `${a.code} ${a.name}`).sort(), `${t.table}: same kommuner as PSKAT`);
}

const range = (t, code, series, lo, hi, { allowNull = false } = {}) => {
  const v = t.data[code][series];
  if (v === null && allowNull) return;
  assert.ok(typeof v === "number" && v >= lo && v <= hi, `${t.table} ${code} ${series}: ${v} outside [${lo}, ${hi}]`);
};

// PSKAT: every kommune has all three rates, inside sane ranges. Grundskyld is capped at 30 promille (ESL § 28).
for (const a of [...ref, { code: "000" }]) {
  range(tables.PSKAT, a.code, "KOM", 20, 30);
  range(tables.PSKAT, a.code, "KIRKE", 0.1, 2);
  range(tables.PSKAT, a.code, "GRUND", 0, 30);
}

// PSKAT GRUND equals EJDSK2 code 1 (grundskyldspromille) for the same area and year.
assert.equal(tables.PSKAT.period, tables.EJDSK2.period, "PSKAT and EJDSK2 have the same period");
let grundChecked = 0;
for (const a of tables.PSKAT.areas) {
  const p = tables.PSKAT.data[a.code]?.GRUND;
  const e = tables.EJDSK2.data[a.code]?.["1"];
  assert.equal(p, e, `GRUND ${a.code} ${a.name}: PSKAT ${p} vs EJDSK2 ${e}`);
  grundChecked++;
}

// RES88: kroner per year, null where the care type does not exist. Lunch 0 means "included", and must stay 0.
const careSeries = ["F47", "F03", "F50", "F55"];
for (const a of [...ref, { code: "000" }]) {
  for (const s of careSeries) range(tables.RES88, a.code, s, 1000, 100000, { allowNull: true });
  for (const s of ["F58", "F59"]) range(tables.RES88, a.code, s, 0, 30000, { allowNull: true });
}
for (const s of careSeries) {
  const published = ref.filter((a) => tables.RES88.data[a.code][s] !== null).length;
  assert.ok(published >= 85, `RES88 ${s}: only ${published} kommuner published`);
}
// From 2013 the age-integrated series are folded into vuggestue/børnehave (RES88 footnote): all '..'.
for (const s of ["F51", "F52", "F60"]) assert.equal(tables.RES88.data["000"][s], null, `RES88 000 ${s} is '..'`);
const lunchZero = ref.filter((a) => tables.RES88.data[a.code].F58 === 0).length;
const lunchNull = ref.filter((a) => tables.RES88.data[a.code].F58 === null).length;
assert.ok(lunchZero > 0, "RES88 F58: some kommuner publish 0 (lunch included); zeros were not dropped");
const careMissing = ref.filter((a) => careSeries.some((s) => tables.RES88.data[a.code][s] === null)).length;

// BOERN8: children per adult, 0-10 (DST publishes 0,0 for a few kommuner).
for (const a of [...ref, { code: "000" }]) for (const s of ["1", "2", "3"]) range(tables.BOERN8, a.code, s, 0, 10);

for (const t of Object.values(tables)) {
  console.log(`ok ${t.table} ${t.period} (updated ${t.updated}): ${kommuner(t).length} kommuner, ${t.stats.present} values, ${t.stats.missing} '..'`);
}
console.log(`ok PSKAT ${tables.PSKAT.period} matches the tax constants (RULES_YEAR ${rulesYear})`);
console.log(`ok PSKAT GRUND = EJDSK2 grundskyldspromille for ${grundChecked} areas`);
console.log(`ok RES88: ${careMissing} kommuner with at least one care type '..', F58 lunch: ${lunchZero} × 0 (included), ${lunchNull} × '..'`);
