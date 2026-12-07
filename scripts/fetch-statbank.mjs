#!/usr/bin/env node
// Fetches PSKAT, RES88, BOERN8 and EJDSK2 from Danmarks Statistik (api.statbank.dk, keyless, CC BY 4.0)
// for every area (Hele landet, regions where published, 98 kommuner) and the latest period at or before
// RULES_YEAR. A newer year on the table is left until the constants are re-verified and RULES_YEAR moves.
// Writes raw extracts to data/statbank/<TABLE>.json and data/manifest.json. Run with: npm run data
//
// Nothing is computed or estimated here: values are stored exactly as published, `..` becomes null.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { API, LICENCE, TABLES, dataRequest, describe, isKommuneCode, parseCsv, parseRulesYear } from "./lib/statbank.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "data", "statbank");

async function request(url, init, attempt = 1) {
  try {
    const res = await fetch(url, init);
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res;
  } catch (err) {
    if (attempt >= 4) throw err;
    const wait = 1000 * 2 ** attempt;
    console.warn(`  retry ${attempt} in ${wait} ms (${err.message})`);
    await new Promise((r) => setTimeout(r, wait));
    return request(url, init, attempt + 1);
  }
}

async function fetchTable(t, rulesYear) {
  const infoUrl = `${API}/tableinfo/${t.id}?format=JSON&lang=da`;
  const info = await (await request(infoUrl)).json();
  if (!info.active) throw new Error(`${t.id} is not active`);
  const { period, areas, series } = describe(info, t, rulesYear);
  const body = dataRequest(t, period);
  const csv = await (
    await request(`${API}/data`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
  ).text();
  const { data, stats } = parseCsv(csv, t);
  const expected = areas.length * series.length;
  if (stats.cells !== expected) throw new Error(`${t.id}: expected ${expected} cells, got ${stats.cells}`);
  const kommuner = areas.filter((a) => isKommuneCode(a.code));
  return {
    table: t.id,
    title: info.text,
    description: info.description,
    unit: info.unit,
    footnote: info.footnote ? { text: info.footnote.text, mandatory: !!info.footnote.mandatory } : null,
    documentationUrl: info.documentation?.url ?? null,
    updated: info.updated,
    period,
    sourceUrl: `https://www.statistikbanken.dk/${t.id}`,
    api: { tableinfo: infoUrl, data: `${API}/data`, body },
    fetchedAt: new Date().toISOString(),
    licence: LICENCE.name,
    note: t.note,
    variables: { area: t.area, series: t.series },
    areas,
    series,
    // data[areaCode][seriesCode] = number | null (null = `..`, not published / does not exist)
    data,
    stats: { ...stats, areas: areas.length, kommuner: kommuner.length },
  };
}

async function main() {
  const rulesYear = parseRulesYear(await readFile(path.join(ROOT, "src/lib/constants.ts"), "utf8"));
  await mkdir(OUT_DIR, { recursive: true });
  const manifest = {
    publisher: "Danmarks Statistik",
    api: API,
    licence: LICENCE,
    sample: false,
    generatedAt: new Date().toISOString(),
    sources: [],
  };
  for (const t of TABLES) {
    process.stdout.write(`${t.id} (${t.note}) ... `);
    const out = await fetchTable(t, rulesYear);
    const file = `statbank/${t.id}.json`;
    await writeFile(path.join(ROOT, "data", file), JSON.stringify(out, null, 1) + "\n");
    console.log(
      `period ${out.period}, updated ${out.updated}, ${out.stats.kommuner} kommuner, ` +
        `${out.stats.present} values, ${out.stats.missing} '..'`,
    );
    manifest.sources.push({
      table: out.table,
      title: out.title,
      url: out.sourceUrl,
      apiUrl: out.api.tableinfo,
      documentationUrl: out.documentationUrl,
      licence: LICENCE.name,
      period: out.period,
      updated: out.updated,
      unit: out.unit,
      fetchedAt: out.fetchedAt,
      file,
      cells: out.stats.cells,
      present: out.stats.present,
      missing: out.stats.missing,
      areas: out.stats.areas,
      kommuner: out.stats.kommuner,
      sample: false,
    });
  }
  await writeFile(path.join(ROOT, "data", "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");
  console.log(`Wrote ${TABLES.length} tables to data/statbank/ and data/manifest.json`);
}

main().catch((err) => {
  console.error(`\nFAILED: ${err.message}`);
  process.exit(1);
});
