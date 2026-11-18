// Regression tests for the repo plumbing: npm hooks on a clean checkout and the data-refresh dry run.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { backdate, SIMULATED_OLD_UPDATED } from "../../scripts/simulate-update.mjs";
import { diffManifests } from "../../scripts/data-changes.mjs";

const root = path.resolve(__dirname, "../..");
const read = (f: string) => readFileSync(path.join(root, f), "utf8");
const pkg = JSON.parse(read("package.json"));
const manifest = JSON.parse(read("data/manifest.json"));

describe("npm scripts on a clean checkout", () => {
  it("dev, typecheck, test and build generate public/data/kommuner.json first", () => {
    for (const hook of ["predev", "pretypecheck", "pretest", "prebuild"]) expect(pkg.scripts[hook], hook).toMatch(/npm run data:build/);
  });
  it("CI does not generate the client data by hand (that would mask a missing hook)", () => {
    expect(read(".github/workflows/ci.yml")).not.toMatch(/run: npm run data:build/);
  });
});

describe("data-refresh dry run", () => {
  it("back-dating the old manifest makes the committed data look updated", () => {
    const old = backdate(manifest);
    expect(old.sources.find((s: { table: string }) => s.table === "RES88").updated).toBe(SIMULATED_OLD_UPDATED);
    expect(manifest.sources.find((s: { table: string }) => s.table === "RES88").updated).not.toBe(SIMULATED_OLD_UPDATED);
    expect(diffManifests(old, manifest).map((c: { table: string }) => c.table)).toEqual(["RES88"]);
  });
  it("the workflow edits the old copy in RUNNER_TEMP, never data/manifest.json", () => {
    const wf = read(".github/workflows/data-refresh.yml");
    expect(wf).toContain('node scripts/simulate-update.mjs "$RUNNER_TEMP/manifest.old.json"');
    expect(wf).not.toMatch(/writeFileSync\([^)]*data\/manifest\.json/);
    // The real metadata in data/ still matches its extract, which is what data:check requires.
    for (const s of manifest.sources) expect(JSON.parse(read(path.join("data", s.file))).updated, s.table).toBe(s.updated);
  });
});
