#!/usr/bin/env node
// Dry run for .github/workflows/data-refresh.yml: back-date RES88's "updated" in the OLD (committed) manifest copy,
// so the freshly fetched data looks newer. This exercises the comparison without writing fabricated source metadata
// into data/. scripts/refresh-plan.mjs uses backdate() and opens no PR when the fetch has nothing to propose.
// Usage: node scripts/simulate-update.mjs <old-manifest.json>
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

export const SIMULATED_OLD_UPDATED = "2000-01-01T08:00:00";

/** Returns a copy of the manifest with RES88 marked as last updated long ago. */
export function backdate(manifest, table = "RES88") {
  const m = structuredClone(manifest);
  const s = m.sources.find((x) => x.table === table);
  if (!s) throw new Error(`simulate-update: ${table} is not in the manifest`);
  s.updated = SIMULATED_OLD_UPDATED;
  return m;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file] = process.argv.slice(2);
  if (!file) throw new Error("usage: node scripts/simulate-update.mjs <old-manifest.json>");
  const m = JSON.parse(await readFile(file, "utf8"));
  await writeFile(file, JSON.stringify(backdate(m), null, 2) + "\n");
  console.error(`simulate-update: RES88 "updated" in ${file} set to ${SIMULATED_OLD_UPDATED}`);
}
