#!/usr/bin/env node
// Compares a freshly fetched data/manifest.json with the committed one and prints a Markdown summary.
// Exit code 0 = something changed (summary on stdout), 3 = nothing changed. Used by .github/workflows/data-refresh.yml.
// Usage: node scripts/data-changes.mjs <old-manifest.json> [<new-manifest.json>]
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

/** Pure diff of two manifests (period and DST's "updated" timestamp per table). fetchedAt is ignored. */
export function diffManifests(oldM, newM) {
  const before = new Map(oldM.sources.map((t) => [t.table, t]));
  const changes = [];
  for (const t of newM.sources) {
    const o = before.get(t.table);
    if (!o) changes.push({ table: t.table, kind: "new", period: t.period, updated: t.updated });
    else if (o.period !== t.period || o.updated !== t.updated)
      changes.push({ table: t.table, kind: "changed", from: { period: o.period, updated: o.updated }, to: { period: t.period, updated: t.updated } });
  }
  for (const o of oldM.sources) if (!newM.sources.some((t) => t.table === o.table)) changes.push({ table: o.table, kind: "removed" });
  return changes;
}

export function summary(changes) {
  const lines = ["| Table | Before | After |", "|---|---|---|"];
  for (const c of changes) {
    if (c.kind === "changed") lines.push(`| ${c.table} | ${c.from.period}, updated ${c.from.updated} | ${c.to.period}, updated ${c.to.updated} |`);
    else if (c.kind === "new") lines.push(`| ${c.table} | (not cached) | ${c.period}, updated ${c.updated} |`);
    else lines.push(`| ${c.table} | cached | removed from the fetch list |`);
  }
  return lines.join("\n");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [oldPath, newPath = "data/manifest.json"] = process.argv.slice(2);
  const oldM = JSON.parse(await readFile(oldPath, "utf8"));
  const newM = JSON.parse(await readFile(newPath, "utf8"));
  const changes = diffManifests(oldM, newM);
  if (!changes.length) {
    console.error("No Danmarks Statistik table changed (period and updated date are the same).");
    process.exit(3);
  }
  console.log(summary(changes));
}
