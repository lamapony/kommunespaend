// Explicit tax-year handling (review of #1): new PSKAT rates for another year must never run on 2026 deductions.
import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { CONSTANTS, RULES_YEAR } from "@/lib/constants";
import { SOURCES } from "@/lib/data";

const root = path.resolve(__dirname, "../..");

describe("tax year", () => {
  it("every constant is verified for RULES_YEAR, and the shipped PSKAT period is that year", () => {
    for (const c of CONSTANTS) expect(c.year, c.id).toBe(RULES_YEAR);
    expect(SOURCES.PSKAT.period).toBe(String(RULES_YEAR));
  });

  it("data:check stops with an explicit message when PSKAT moves to a year the constants do not cover", () => {
    const tmp = mkdtempSync(path.join(tmpdir(), "ks-taxyear-"));
    try {
      for (const d of ["data", "scripts", "src/lib"]) cpSync(path.join(root, d), path.join(tmp, d), { recursive: true });
      const next = String(RULES_YEAR + 1);
      const mf = path.join(tmp, "data/manifest.json");
      const m = JSON.parse(readFileSync(mf, "utf8"));
      for (const s of m.sources) if (s.table === "PSKAT" || s.table === "EJDSK2") s.period = next;
      writeFileSync(mf, JSON.stringify(m));
      for (const t of ["PSKAT", "EJDSK2"]) {
        const f = path.join(tmp, `data/statbank/${t}.json`);
        writeFileSync(f, JSON.stringify({ ...JSON.parse(readFileSync(f, "utf8")), period: next }));
      }
      let err = "";
      try {
        execFileSync(process.execPath, [path.join(tmp, "scripts/check-data.mjs")], { stdio: "pipe" });
      } catch (e) {
        err = String((e as { stderr: Buffer }).stderr);
      }
      expect(err).toContain(`PSKAT is now ${next}, but the tax constants in src/lib/constants.ts are for ${RULES_YEAR}`);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
