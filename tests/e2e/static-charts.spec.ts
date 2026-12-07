import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";
import path from "node:path";
import { byCode, KOMMUNER, SOURCES } from "../../src/lib/data";
import { barScale, compare, lunchFor, rowDiff, type CareType } from "../../src/lib/model";
import { kr } from "../../src/lib/format";

// Read exported HTML, not a hydrated DOM: JS cannot rescue an empty or zero-width first render.
test("default pair has final care bars, shared scale and source scope in static HTML", () => {
  const html = readFileSync(path.resolve(__dirname, "../../out/index.html"), "utf8");
  const A = byCode("101")!;
  const B = byCode("147")!;
  const previews = (["dagpleje", "vuggestue", "boernehave", "sfo"] as CareType[]).map((type) =>
    compare(A, B, { incomeKind: "gross", adults: [], children: [type], landValue: null }),
  );
  const scale = barScale(previews);
  const diffs = previews.map((c) => rowDiff(c.lines[0], lunchFor(c, c.lines[0]))).filter((d): d is number => d !== null);
  const charts = [...html.matchAll(/<figure[^>]*data-difference-chart="RES88"[^>]*>(.*?)<\/figure>/g)].map((m) => m[1].replaceAll("<!-- -->", ""));
  expect(charts).toHaveLength(diffs.length);
  for (const [i, chart] of charts.entries()) {
    expect(chart).toContain(`RES88 ${SOURCES.RES88.period}`);
    expect(chart).toContain(`Skala: 0 til ${kr(scale)} på hver side.`);
    expect(chart).toContain("<figcaption");
    expect(chart).toContain('data-testid="bar-track"');
    if (Math.round(diffs[i]) === 0) {
      expect(chart).toContain("Samme beløb");
      expect(chart).not.toContain('data-testid="bar"');
    } else {
      expect(chart).toContain(`style="width:${Math.min(50, Math.abs(diffs[i]) / scale * 50)}%"`);
      expect(chart).toContain("Forskel om året.");
      expect(chart).toContain(diffs[i] < 0 ? A.name : B.name);
    }
  }
});

test("all kommune rank strips have final positions and source scope before JavaScript", () => {
  for (const k of KOMMUNER) {
    const html = readFileSync(path.resolve(__dirname, `../../out/kommune/${k.slug}.html`), "utf8");
    expect(html, k.name).toMatch(/style="left:calc\(0\.5rem \+ [\d.]+ \* \(100% - 1rem\)\)"/);
    expect(html).toContain("Lavest til venstre, højest til højre");
    expect(html).toContain("hele landet");
    for (const table of ["PSKAT", "RES88"] as const) {
      expect(html).toContain(SOURCES[table].period);
      expect(html).toContain(SOURCES[table].url.replaceAll("&", "&amp;"));
    }
    expect(html).not.toContain("NaN");
  }
});
