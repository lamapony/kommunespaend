// A network failure must not replace any part of the last complete data snapshot.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { refreshTables } from "../../scripts/fetch-statbank.mjs";
import { TABLES } from "../../scripts/lib/statbank.mjs";

const root = path.resolve(__dirname, "../..");
const files = ["manifest.json", ...TABLES.map((t) => `statbank/${t.id}.json`)];
const dirs: string[] = [];
const bytes = (dir: string) => files.map((file) => readFileSync(path.join(dir, file), "utf8"));
const updatedTable = (id: string) => ({
  ...JSON.parse(readFileSync(path.join(root, "data/statbank", `${id}.json`), "utf8")),
  fetchedAt: "2099-01-01T00:00:00.000Z",
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true });
});

function snapshot() {
  mkdirSync(path.join(root, ".orchestra"), { recursive: true });
  const dir = mkdtempSync(path.join(root, ".orchestra/fetch-test-"));
  dirs.push(dir);
  cpSync(path.join(root, "data"), dir, { recursive: true });
  vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  vi.spyOn(console, "log").mockImplementation(() => {});
  return dir;
}

describe("refreshTables", () => {
  it.each(TABLES.map((t) => t.id))("keeps every cached file byte-for-byte when %s fails", async (failedId) => {
    const outDir = snapshot();
    const before = bytes(outDir);
    const loadTable = vi.fn(async ({ id }: { id: string }) => {
      if (id === failedId) throw new Error("Simulated API failure");
      return updatedTable(id);
    });
    await expect(refreshTables({ outDir, loadTable })).rejects.toThrow("Simulated API failure");
    expect(bytes(outDir)).toEqual(before);
    expect(loadTable.mock.calls.map(([t]) => t.id)).toEqual(TABLES.slice(0, TABLES.findIndex((t) => t.id === failedId) + 1).map((t) => t.id));
  });

  it("writes all four extracts and matching manifest only after every fetch succeeds", async () => {
    const outDir = snapshot();
    const before = bytes(outDir);
    await refreshTables({ outDir, loadTable: async ({ id }: { id: string }) => {
      expect(bytes(outDir)).toEqual(before); // Including while the fourth table is being fetched.
      return updatedTable(id);
    } });
    const manifest = JSON.parse(readFileSync(path.join(outDir, "manifest.json"), "utf8"));
    expect(manifest.sources.map((s: { table: string }) => s.table)).toEqual(TABLES.map((t) => t.id));
    for (const source of manifest.sources) {
      const table = JSON.parse(readFileSync(path.join(outDir, source.file), "utf8"));
      expect(table).toEqual(updatedTable(source.table));
      expect(source.fetchedAt).toBe(table.fetchedAt);
      expect(source.period).toBe(table.period);
      expect(source.updated).toBe(table.updated);
    }
  });
});
