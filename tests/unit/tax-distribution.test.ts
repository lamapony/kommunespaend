import { describe, expect, it } from "vitest";
import type { Area } from "../../src/lib/data";
import { taxDistribution } from "../../src/lib/tax-distribution";

function area(code: string, rate: number | null): Area {
  return { code, name: code, slug: code, tax: { KOM: rate, KIRKE: null, GRUND: null }, care: { F47: null, F03: null, F50: null, F55: null, F58: null, F59: null }, ratio: { "1": null, "2": null, "3": null } };
}

describe("national municipal tax distribution", () => {
  it("keeps all endpoint ties, including zero, and excludes missing rates", () => {
    const result = taxDistribution([area("a", null), area("b", 0), area("c", 26.3), area("d", 0), area("e", 26.3), area("f", 24)]);
    expect(result.published.map(({ rate }) => rate)).toEqual([0, 26.3, 0, 26.3, 24]);
    expect(result.missing.map(({ code }) => code)).toEqual(["a"]);
    expect(result.range).toMatchObject({ min: 0, max: 26.3 });
    expect(result.range!.lowest.map(({ code }) => code)).toEqual(["b", "d"]);
    expect(result.range!.highest.map(({ code }) => code)).toEqual(["c", "e"]);
  });

  it("has no range when no rate is published", () => {
    expect(taxDistribution([]).range).toBeNull();
    expect(taxDistribution([area("a", null)])).toEqual({ published: [], missing: [area("a", null)], range: null });
  });

  it("does not invent a spread when every published rate is the same", () => {
    const result = taxDistribution([area("a", 25), area("b", 25)]);
    expect(result.range!.min).toBe(25);
    expect(result.range!.max).toBe(25);
    expect(result.range!.lowest).toHaveLength(2);
    expect(result.range!.highest).toHaveLength(2);
  });
});
