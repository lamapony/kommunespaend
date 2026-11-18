// Regression tests for the repo plumbing: npm hooks on a clean checkout and the data-refresh dry run.
import { afterEach, describe, expect, it } from "vitest";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { backdate, SIMULATED_OLD_UPDATED } from "../../scripts/simulate-update.mjs";
import { diffManifests } from "../../scripts/data-changes.mjs";
import { contentDiffers, planFromDirs, refreshPlan } from "../../scripts/refresh-plan.mjs";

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
  it("the workflow back-dates only the old copy in RUNNER_TEMP, never data/manifest.json", () => {
    const wf = read(".github/workflows/data-refresh.yml");
    expect(wf).toContain('cp -R data "$RUNNER_TEMP/data.old"');
    expect(wf).toContain('node scripts/refresh-plan.mjs "$RUNNER_TEMP/data.old" data $flag');
    expect(wf).not.toMatch(/writeFileSync\([^)]*data\/manifest\.json/);
    // The real metadata in data/ still matches its extract, which is what data:check requires.
    for (const s of manifest.sources) expect(JSON.parse(read(path.join("data", s.file))).updated, s.table).toBe(s.updated);
  });
});

// Review of #2: a dry run could report a RES88 change with nothing to propose. The fetch rewrites its own
// timestamps every run, so "git add data" always had something to commit: a PR that looked like an update but held
// only new fetchedAt values. The plan now separates a simulated detection from an actual proposal.
describe("refresh plan: simulated detection vs actual proposal", () => {
  const tmp: string[] = [];
  afterEach(() => tmp.splice(0).forEach((d) => rmSync(d, { recursive: true, force: true })));
  /** A copy of data/ as a fresh fetch would write it: same content, new fetch timestamps, plus optional edits. */
  function fetched(edit: (dir: string) => void = () => {}) {
    const dir = mkdtempSync(path.join(os.tmpdir(), "ks-fetch-"));
    tmp.push(dir);
    cpSync(path.join(root, "data"), dir, { recursive: true });
    const now = "2099-01-01T00:00:00.000Z";
    const m = JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8"));
    m.generatedAt = now;
    for (const s of m.sources) {
      s.fetchedAt = now;
      const f = path.join(dir, s.file);
      writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), fetchedAt: now }, null, 1) + "\n");
    }
    writeFileSync(path.join(dir, "manifest.json"), JSON.stringify(m, null, 2) + "\n");
    edit(dir);
    return dir;
  }
  const dataDir = path.join(root, "data");

  it("an unchanged fetch differs only in timestamps, which do not count", async () => {
    const dir = fetched();
    expect(read("data/manifest.json")).not.toBe(readFileSync(path.join(dir, "manifest.json"), "utf8")); // Git would see a change
    expect(contentDiffers(manifest, JSON.parse(readFileSync(path.join(dir, "manifest.json"), "utf8")))).toBe(false);
    expect((await planFromDirs(dataDir, dir)).action).toBe("none");
  });

  it("dry run on an unchanged fetch: the simulated update is detected, but nothing is proposed (no PR)", async () => {
    const plan = await planFromDirs(dataDir, fetched(), true);
    expect(plan.action).toBe("simulated");
    expect(plan.summary).toMatch(/detected the simulated RES88 update/);
    expect(plan.summary).toMatch(/No pull request is opened/);
  });

  it("a real change is proposed, with the real diff only (the dry-run back-dating never reaches the PR text)", async () => {
    const dir = fetched((d) => {
      const f = path.join(d, "statbank/RES88.json");
      const t = JSON.parse(readFileSync(f, "utf8"));
      t.data["101"].F03 += 1;
      writeFileSync(f, JSON.stringify(t));
    });
    for (const simulate of [false, true]) {
      const plan = await planFromDirs(dataDir, dir, simulate);
      expect(plan.action, `simulate=${simulate}`).toBe("propose");
      expect(plan.summary).toContain("`data/statbank/RES88.json`");
      expect(plan.summary).not.toContain("2000-01-01");
    }
  });

  it("a new DST updated date is proposed with the manifest table", async () => {
    const dir = fetched((d) => {
      const m = JSON.parse(readFileSync(path.join(d, "manifest.json"), "utf8"));
      m.sources.find((s: { table: string }) => s.table === "PSKAT").updated = "2099-12-01T08:00:00";
      writeFileSync(path.join(d, "manifest.json"), JSON.stringify(m));
    });
    const plan = await planFromDirs(dataDir, dir);
    expect(plan.action).toBe("propose");
    expect(plan.summary).toMatch(/\| PSKAT \|/);
  });

  it("a dry run that fails to detect the simulated update fails loudly", () => {
    expect(() => refreshPlan({ changedFiles: [], changes: [], simulate: true, simulated: [] })).toThrow(/did not detect/);
  });

  it("the workflow opens a PR only for a proposal; the checks still run on a dry run", () => {
    const wf = read(".github/workflows/data-refresh.yml");
    const step = (name: string) => wf.slice(wf.indexOf(`- name: ${name}`)).split("\n")[1];
    expect(step("Open a pull request")).toContain("steps.plan.outputs.action == 'propose'");
    expect(step("Full checks on the new data")).toContain("steps.plan.outputs.action != 'none'");
    expect(wf).not.toContain("[dry run, do not merge]");
  });
});
