#!/usr/bin/env node
// Turns the raw StatBank extracts (data/statbank/*.json) into one compact file the site uses:
// public/data/kommuner.json. Values are copied unchanged (null stays null); nothing is computed or estimated.
// Run with: npm run data:build (also runs before `npm run build` and `npm test`).

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isKommuneCode } from "./lib/statbank.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const OUT_FILE = path.join(ROOT, "public", "data", "kommuner.json");

/** Series the site uses, per table. Everything else stays in data/statbank only. */
export const SERIES = {
  PSKAT: ["KOM", "KIRKE", "GRUND"],
  RES88: ["F47", "F03", "F50", "F55", "F58", "F59"],
  BOERN8: ["1", "2", "3"],
};

/** URL slug: lower case, æ ø å spelled out the Danish way, anything else becomes a hyphen. */
export function slugify(name) {
  return name
    .toLowerCase()
    .replace(/æ/g, "ae")
    .replace(/ø/g, "oe")
    .replace(/å/g, "aa")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const pick = (t, area, codes) => Object.fromEntries(codes.map((c) => [c, t.data[area]?.[c] ?? null]));

export function buildClientData(tables, manifest) {
  /** @type {Record<string, any>} */
  const sources = {};
  for (const id of ["PSKAT", "RES88", "BOERN8", "EJDSK2"]) {
    const t = tables[id];
    sources[id] = {
      table: t.table,
      title: t.title,
      period: t.period,
      updated: t.updated,
      fetchedAt: t.fetchedAt,
      url: t.sourceUrl,
      unit: t.unit,
      series: Object.fromEntries(t.series.map((s) => [s.code, s.label])),
    };
  }
  const row = (code, name) => ({
    code,
    name,
    slug: slugify(name),
    tax: pick(tables.PSKAT, code, SERIES.PSKAT),
    care: pick(tables.RES88, code, SERIES.RES88),
    ratio: pick(tables.BOERN8, code, SERIES.BOERN8),
  });
  const national = row("000", tables.PSKAT.areas.find((a) => a.code === "000").name);
  const kommuner = tables.PSKAT.areas
    .filter((a) => isKommuneCode(a.code))
    .map((a) => row(a.code, a.name))
    .sort((x, y) => x.name.localeCompare(y.name, "da"));
  const slugs = new Set(kommuner.map((k) => k.slug));
  if (slugs.size !== kommuner.length) throw new Error("Duplicate kommune slug");
  return {
    sample: !!manifest.sample,
    generatedFrom: manifest.generatedAt,
    licence: manifest.licence,
    sources,
    national,
    kommuner,
  };
}

async function main() {
  const manifest = JSON.parse(await readFile(path.join(ROOT, "data", "manifest.json"), "utf8"));
  const tables = {};
  for (const s of manifest.sources) tables[s.table] = JSON.parse(await readFile(path.join(ROOT, "data", s.file), "utf8"));
  const out = buildClientData(tables, manifest);
  await mkdir(path.dirname(OUT_FILE), { recursive: true });
  const json = JSON.stringify(out);
  await writeFile(OUT_FILE, json + "\n");
  console.log(
    `Wrote public/data/kommuner.json: ${out.kommuner.length} kommuner, ${(json.length / 1024).toFixed(1)} KB ` +
      `(${(gzipSync(json).length / 1024).toFixed(1)} KB gzip)`,
  );
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(`FAILED: ${err.message}`);
    process.exit(1);
  });
}
