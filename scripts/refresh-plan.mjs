#!/usr/bin/env node
// Decides what .github/workflows/data-refresh.yml does after a fetch: propose a PR, report a dry run, or nothing.
//
// A PR is proposed only when the fetched data/ differs from the committed copy in content. The fetch rewrites its
// own timestamps (fetchedAt, generatedAt) every run, so those are ignored. A dry run (--simulate) back-dates RES88
// in the OLD manifest to prove the comparison detects an update; if the fetch matches the committed data, that is
// reported as "simulated" and no PR is opened, because there is nothing to propose.
//
// Usage: node scripts/refresh-plan.mjs <old-data-dir> <new-data-dir> [--simulate]
// Prints the Markdown summary on stdout and writes action=propose|simulated|none to $GITHUB_OUTPUT when set.
import { appendFile, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { diffManifests, summary } from "./data-changes.mjs";
import { backdate } from "./simulate-update.mjs";

/** Keys the fetch sets to "now" on every run. They never count as a change. */
export const VOLATILE_KEYS = ["fetchedAt", "generatedAt"];

const strip = (v) =>
  Array.isArray(v)
    ? v.map(strip)
    : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).filter(([k]) => !VOLATILE_KEYS.includes(k)).map(([k, x]) => [k, strip(x)]))
      : v;

/** True when two parsed data files differ in anything but the fetch timestamps. */
export function contentDiffers(a, b) {
  return JSON.stringify(strip(a)) !== JSON.stringify(strip(b));
}

/**
 * Pure decision.
 * - changedFiles: data files whose content (timestamps ignored) differs from the committed copy.
 * - changes: manifest diff of the committed vs the fetched data (period, DST "updated").
 * - simulated: manifest diff with RES88 back-dated in the committed copy; only on a dry run.
 */
export function refreshPlan({ changedFiles, changes, simulate, simulated = [] }) {
  if (changedFiles.length) {
    const table = changes.length
      ? summary(changes)
      : "Danmarks Statistik kept the same period and updated date, but the extracted cells changed.";
    return { action: "propose", summary: `${table}\n\nChanged files: ${changedFiles.map((f) => `\`data/${f}\``).join(", ")}` };
  }
  if (simulate) {
    if (!simulated.some((c) => c.table === "RES88")) throw new Error("refresh-plan: the dry run did not detect the simulated RES88 update");
    return {
      action: "simulated",
      summary:
        "Dry run: the comparison detected the simulated RES88 update.\n\n" +
        summary(simulated) +
        "\n\nThe fetch matches the committed data (only the fetch timestamps differ), so there is nothing to propose. " +
        "No pull request is opened. The full checks still run on the fetched data.",
    };
  }
  return { action: "none", summary: "No Danmarks Statistik table changed. Nothing to propose." };
}

async function readJson(file) {
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
}

/** Reads both data directories and returns the plan. */
export async function planFromDirs(oldDir, newDir, simulate = false) {
  const oldM = await readJson(path.join(oldDir, "manifest.json"));
  const newM = await readJson(path.join(newDir, "manifest.json"));
  const files = ["manifest.json", ...new Set([...oldM.sources, ...newM.sources].map((s) => s.file))];
  const changedFiles = [];
  for (const f of files) {
    const [a, b] = await Promise.all([readJson(path.join(oldDir, f)), readJson(path.join(newDir, f))]);
    if (a === null || b === null ? a !== b : contentDiffers(a, b)) changedFiles.push(f);
  }
  return refreshPlan({
    changedFiles,
    changes: diffManifests(oldM, newM),
    simulate,
    simulated: simulate ? diffManifests(backdate(oldM), newM) : [],
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const [oldDir, newDir] = args.filter((a) => !a.startsWith("--"));
  if (!oldDir || !newDir) throw new Error("usage: node scripts/refresh-plan.mjs <old-data-dir> <new-data-dir> [--simulate]");
  const plan = await planFromDirs(oldDir, newDir, args.includes("--simulate"));
  console.log(plan.summary);
  console.error(`refresh-plan: ${plan.action}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `action=${plan.action}\n`);
}
