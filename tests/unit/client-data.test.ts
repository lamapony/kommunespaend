// The compact client file must carry every used cell unchanged: numbers equal, '..' still null, 0 still 0.
import { describe, expect, it } from "vitest";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { buildClientData, slugify, SERIES } from "../../scripts/build-client-data.mjs";

const root = path.resolve(__dirname, "../..");
const manifest = JSON.parse(readFileSync(path.join(root, "data/manifest.json"), "utf8"));
const tables: Record<string, { data: Record<string, Record<string, number | null>>; period: string; table: string }> = {};
for (const s of manifest.sources) tables[s.table] = JSON.parse(readFileSync(path.join(root, "data", s.file), "utf8"));
const built = buildClientData(tables, manifest);
const onDisk = JSON.parse(readFileSync(path.join(root, "public/data/kommuner.json"), "utf8"));

describe("build-client-data", () => {
  it("public/data/kommuner.json is what buildClientData produces, under 150 KB", () => {
    expect(onDisk).toEqual(built);
    expect(statSync(path.join(root, "public/data/kommuner.json")).size).toBeLessThan(150 * 1024);
  });

  it("98 kommuner plus Hele landet, unique slugs", () => {
    expect(built.kommuner).toHaveLength(98);
    expect(built.national.code).toBe("000");
    expect(new Set(built.kommuner.map((k: { slug: string }) => k.slug)).size).toBe(98);
  });

  it("every used cell equals the raw extract (null stays null, 0 stays 0)", () => {
    let nulls = 0;
    let zeros = 0;
    let n = 0;
    for (const k of [built.national, ...built.kommuner]) {
      for (const [field, table] of [["tax", "PSKAT"], ["care", "RES88"], ["ratio", "BOERN8"]] as const) {
        for (const code of SERIES[table]) {
          const raw = tables[table].data[k.code][code];
          expect(k[field][code], `${table} ${k.code} ${code}`).toBe(raw);
          if (raw === null) nulls++;
          if (raw === 0) zeros++;
          n++;
        }
      }
    }
    expect(n).toBe(99 * 12);
    expect(nulls).toBeGreaterThan(0);
    expect(zeros).toBeGreaterThan(0);
  });

  it("sources carry table, period and the official page", () => {
    expect(built.sources.PSKAT).toMatchObject({ table: "PSKAT", period: tables.PSKAT.period, url: "https://www.statistikbanken.dk/PSKAT" });
    expect(built.sources.BOERN8.period).toBe(tables.BOERN8.period);
  });

  it("slugify spells æ ø å the Danish way", () => {
    expect(slugify("København")).toBe("koebenhavn");
    expect(slugify("Lyngby-Taarbæk")).toBe("lyngby-taarbaek");
    expect(slugify("Ærø")).toBe("aeroe");
    expect(slugify("Tårnby")).toBe("taarnby");
  });
});

describe("data-changes", () => {
  it("reports a changed updated date and ignores fetchedAt", async () => {
    const { diffManifests } = await import("../../scripts/data-changes.mjs");
    const a = { sources: [{ table: "RES88", period: "2026", updated: "2026-04-08T08:00:00", fetchedAt: "x" }] };
    const b = { sources: [{ table: "RES88", period: "2026", updated: "2026-04-08T08:00:00", fetchedAt: "y" }] };
    expect(diffManifests(a, b)).toEqual([]);
    const c = { sources: [{ table: "RES88", period: "2027", updated: "2027-04-08T08:00:00" }] };
    expect(diffManifests(a, c)[0]).toMatchObject({ table: "RES88", kind: "changed" });
  });
});
