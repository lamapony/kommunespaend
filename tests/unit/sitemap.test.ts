// Sitemap lastmod: the newest DST table update, taken from the data, never invented.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { latestUpdate, SOURCES } from "@/lib/data";
import sitemap from "@/app/sitemap";

const manifest = JSON.parse(readFileSync(path.resolve(__dirname, "../../data/manifest.json"), "utf8"));
const newest = (manifest.sources as { updated: string }[]).map((s) => s.updated.slice(0, 10)).sort().at(-1);

describe("latestUpdate", () => {
  it("picks the newest table update as YYYY-MM-DD", () => {
    expect(latestUpdate({ a: { updated: "2025-12-02T08:00:00" }, b: { updated: "2026-09-28T08:00:00" }, c: { updated: "2026-04-08T08:00:00" } })).toBe("2026-09-28");
  });

  it("skips a table without a readable date and gives no date when none has one", () => {
    expect(latestUpdate({ a: { updated: "" }, b: { updated: "2026-04-08T08:00:00" } })).toBe("2026-04-08");
    expect(latestUpdate({ a: { updated: "" }, b: { updated: "ukendt" } })).toBeUndefined();
    expect(latestUpdate({})).toBeUndefined();
  });

  it("matches the manifest's newest DST update", () => {
    expect(latestUpdate(SOURCES)).toBe(newest);
  });
});

describe("sitemap", () => {
  it("every URL carries the data's lastmod", () => {
    const entries = sitemap();
    expect(entries).toHaveLength(100);
    for (const e of entries) expect(e.lastModified, e.url).toBe(newest);
  });
});
