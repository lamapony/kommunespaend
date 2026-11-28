// Hand-computed cases. Each case is written out step by step in docs/MODEL.md ("Regneeksempler").
import { describe, expect, it } from "vitest";
import { barScale, compare, rankOf, rankPlacement, shownDiff, stripPos, taxBaseFromGross, taxBaseFromTaxable, type Household } from "@/lib/model";
import type { Area } from "@/lib/data";
import { byCode, KOMMUNER, NATIONAL } from "@/lib/data";
import { readFileSync } from "node:fs";
import path from "node:path";

const PSKAT: { data: Record<string, Record<string, number | null>> } = JSON.parse(
  readFileSync(path.resolve(__dirname, "../../data/statbank/PSKAT.json"), "utf8"),
);

const area = (code: string, tax: [number | null, number | null, number | null], care: Partial<Area["care"]> = {}): Area => ({
  code,
  name: code,
  slug: code,
  tax: { KOM: tax[0], KIRKE: tax[1], GRUND: tax[2] },
  care: { F47: null, F03: null, F50: null, F55: null, F58: null, F59: null, ...care },
  ratio: { "1": null, "2": null, "3": null },
});

// Fixtures: cells as published in PSKAT 2026 and RES88 2026 (fetched 18 Nov 2026). Frozen on purpose, so the
// hand-computed cases in docs/MODEL.md keep their numbers when the live data changes.
const KBH = area("101", [23.39, 0.8, 5.1], { F47: 49140, F03: 50064, F50: 27996, F55: 22462, F58: 8808, F59: 9936 });
const FRB = area("147", [24.5, 0.5, 3.1]);
const FANOE = area("563", [26.1, 1.0, 7.0], { F47: null, F03: 37103, F50: 25971, F55: 23210, F58: 0, F59: 0 });

const hh = (over: Partial<Household> = {}): Household => ({ incomeKind: "gross", adults: [], children: [], landValue: null, ...over });

describe("taxBaseFromGross (2026 rules)", () => {
  it("case 1: 500.000 kr gross", () => {
    const t = taxBaseFromGross(500_000);
    expect(t.amBidrag).toBeCloseTo(40_000, 6);
    expect(t.personligIndkomst).toBeCloseTo(460_000, 6);
    expect(t.beskaeftigelsesfradrag).toBe(63_300); // 12,75 % = 63.750, capped at 63.300
    expect(t.jobfradrag).toBe(3_100); // 4,5 % × 264.800 = 11.916, capped at 3.100
    expect(t.skattepligtig).toBeCloseTo(393_600, 6);
    expect(t.kommunalBase).toBeCloseTo(339_500, 6);
  });
  it("case 2: 200.000 kr gross, below the jobfradrag threshold", () => {
    const t = taxBaseFromGross(200_000);
    expect(t.beskaeftigelsesfradrag).toBeCloseTo(25_500, 6);
    expect(t.jobfradrag).toBe(0);
    expect(t.skattepligtig).toBeCloseTo(158_500, 6);
    expect(t.kommunalBase).toBeCloseTo(104_400, 6);
  });
  it("never goes below zero", () => {
    expect(taxBaseFromGross(40_000).kommunalBase).toBe(0);
    expect(taxBaseFromGross(-5).kommunalBase).toBe(0);
  });
  it("advanced mode subtracts only personfradrag", () => {
    expect(taxBaseFromTaxable(400_000).kommunalBase).toBe(345_900);
  });
});

describe("compare", () => {
  it("case 1: one adult, 500.000 kr, København vs Frederiksberg", () => {
    const c = compare(KBH, FRB, hh({ adults: [{ income: 500_000, church: false }] }));
    expect(c.lines.map((l) => l.id)).toEqual(["kommuneskat"]);
    const k = c.lines[0];
    expect(k.a.kr).toBeCloseTo(79_409.05, 2);
    expect(k.b.kr).toBeCloseTo(83_177.5, 2);
    expect(k.diff).toBeCloseTo(-3_768.45, 2);
    expect(c.total).toBeCloseTo(-3_768.45, 2);
  });

  it("case 3: advanced mode, 400.000 kr taxable, 23,39 % vs 26,30 %", () => {
    const high = area("360", [26.3, 1.0, 17.4]);
    const c = compare(KBH, high, hh({ incomeKind: "taxable", adults: [{ income: 400_000, church: false }] }));
    expect(c.total).toBeCloseTo(-10_065.69, 2);
  });

  it("case 4: two members of folkekirken add a church-tax line on both bases", () => {
    const c = compare(KBH, FRB, hh({ adults: [{ income: 500_000, church: true }, { income: 500_000, church: true }] }));
    const kirke = c.lines.find((l) => l.id === "kirkeskat")!;
    expect(kirke.a.kr).toBeCloseTo(5_432, 6);
    expect(kirke.b.kr).toBeCloseTo(3_395, 6);
    expect(kirke.diff).toBeCloseTo(2_037, 6);
  });

  it("church tax only on the member's base", () => {
    const c = compare(KBH, FRB, hh({ adults: [{ income: 500_000, church: true }, { income: 500_000, church: false }] }));
    expect(c.lines.find((l) => l.id === "kirkeskat")!.a.kr).toBeCloseTo(2_716, 6);
  });

  it("case 5: vuggestue with separate lunch vs lunch included (published 0)", () => {
    const c = compare(KBH, FANOE, hh({ children: ["vuggestue"] }));
    const [care, lunch] = c.lines;
    expect(care.diff).toBe(50_064 - 37_103);
    expect(lunch.a).toEqual({ input: 8808, kr: 8808, status: "ok" });
    expect(lunch.b).toEqual({ input: 0, kr: 0, status: "included" });
    expect(lunch.inTotal).toBe(true);
    expect(c.total).toBe(12_961 + 8_808);
  });

  it("case 6: a care type that does not exist ('..') is excluded from the total, never 0", () => {
    const c = compare(KBH, FANOE, hh({ children: ["dagpleje", "boernehave"] }));
    const dag = c.lines.find((l) => l.id === "barn1-pasning")!;
    expect(dag.b).toEqual({ input: null, kr: null, status: "missing" });
    expect(dag.diff).toBeNull();
    expect(dag.inTotal).toBe(false);
    expect(c.excluded.map((l) => l.id)).toEqual(["barn1-pasning"]);
    expect(c.total).toBe(27_996 - 25_971 + 9_936);
    expect(c.totalA).toBe(27_996 + 9_936);
    expect(c.totalB).toBe(25_971);
  });

  it("lunch is missing too when the care type itself is missing", () => {
    const samsoe = area("741", [26, 1, 7], { F03: null, F58: 0 });
    const c = compare(KBH, samsoe, hh({ children: ["vuggestue"] }));
    expect(c.lines[1].b.status).toBe("missing");
    expect(c.lines[1].inTotal).toBe(false);
  });

  it("lunch missing on one side: only the takst is compared, on both sides (review of #1, København vs Haderslev)", () => {
    // Fixture with the RES88 2026 cells for Haderslev (510): vuggestue 50.523, lunch '..'.
    const had = area("510", [26, 1, 7], { F03: 50_523, F58: null });
    const c = compare(KBH, had, hh({ children: ["vuggestue"] }));
    const [care, lunch] = c.lines;
    expect(care.diff).toBe(50_064 - 50_523);
    expect(lunch.inTotal).toBe(false);
    expect(c.total).toBe(-459); // København's takst is 459 kr. lower; not "Haderslev 8.349 kr. cheaper"
    expect(c.totalA).toBe(50_064);
    expect(c.totalB).toBe(50_523);
  });

  // Review of #2: lunch included in one takst (RES88 0) opposite a lunch rate that is not published ('..'). One
  // takst covers lunch, the other may not, so "kun takst" would compare different services. The child is left out
  // of the total; both takster stay on screen. Fixtures: Fanø vuggestue 37.103 with lunch 0, Haderslev 50.523 '..'.
  describe("case 9: lunch included opposite lunch not published", () => {
    const had = area("510", [26, 1, 7], { F03: 50_523, F58: null });
    for (const [label, A, B] of [
      ["Fanø as A", FANOE, had],
      ["Haderslev as A", had, FANOE],
    ] as const) {
      it(label, () => {
        const c = compare(A, B, hh({ children: ["vuggestue"], adults: [{ income: 500_000, church: false }] }));
        const care = c.lines.find((l) => l.id === "barn1-pasning")!;
        const lunch = c.lines.find((l) => l.id === "barn1-frokost")!;
        expect(care.unlike).toBe("lunch-unlike");
        expect(care.diff).toBeNull();
        expect(care.inTotal).toBe(false);
        expect([care.a.kr as number, care.b.kr as number].sort((x, y) => x - y)).toEqual([37_103, 50_523]); // published takster are kept
        expect(lunch.inTotal).toBe(false);
        expect(c.excluded.map((l) => l.id)).toEqual(["barn1-pasning", "barn1-frokost"]);
        // Only the income tax is in the total; no "billigere" verdict from the care takster.
        expect(c.lines.filter((l) => l.inTotal).map((l) => l.id)).toEqual(["kommuneskat"]);
        expect(c.total).toBeCloseTo(c.lines[0].diff!, 6);
      });
    }
    it("a published lunch price opposite '..' is still compared as takst only (not unlike)", () => {
      expect(compare(KBH, had, hh({ children: ["vuggestue"] })).lines[0].unlike).toBeUndefined();
    });
    it("lunch 0 on both sides is compared in full", () => {
      const c = compare(FANOE, area("999", [25, 1, 7], { F03: 40_000, F58: 0 }), hh({ children: ["vuggestue"] }));
      expect(c.lines[0].inTotal).toBe(true);
      expect(c.lines[1].inTotal).toBe(true);
      expect(c.total).toBe(37_103 - 40_000);
    });
  });

  it("case 7: grundskyld on 80 % of a 2.000.000 kr land value", () => {
    const c = compare(KBH, FRB, hh({ landValue: 2_000_000 }));
    const g = c.lines[0];
    expect(g.a.kr).toBeCloseTo(8_160, 6);
    expect(g.b.kr).toBeCloseTo(4_960, 6);
    expect(g.diff).toBeCloseTo(3_200, 6);
  });

  it("no inputs: no lines, total 0", () => {
    const c = compare(KBH, FRB, hh({ children: ["none"] }));
    expect(c.lines).toEqual([]);
    expect(c.total).toBe(0);
  });
});

// Review of #2: the selected care rows show takst + frokost, so their bars must be scaled from that combined
// difference. Scaling from the largest single line clipped a 1.500 kr. row to the width of a 1.000 kr. row.
describe("barScale", () => {
  const A = area("1", [25, 1, 7], { F03: 11_000, F58: 1_500 });
  const B = area("2", [25, 1, 7], { F03: 10_000, F58: 1_000 });
  it("uses the combined care + lunch difference a row shows", () => {
    const c = compare(A, B, hh({ children: ["vuggestue"] }));
    expect(c.lines.map((l) => l.diff)).toEqual([1_000, 500]);
    expect(shownDiff(c, c.lines[0])).toBe(1_500);
    expect(barScale([c])).toBe(1_500);
  });
  it("is shared with tax rows and takes the largest shown difference", () => {
    const c = compare(A, area("2", [26, 1, 7], { F03: 10_000, F58: 1_000 }), hh({ children: ["vuggestue"], adults: [{ income: 500_000, church: false }] }));
    expect(barScale([c])).toBeCloseTo(Math.max(1_500, Math.abs(c.lines[0].diff!)), 6);
  });
  it("opposite care and lunch gaps net out, as on screen", () => {
    const c = compare(A, area("3", [25, 1, 7], { F03: 10_000, F58: 2_000 }), hh({ children: ["vuggestue"] }));
    expect(barScale([c])).toBe(500);
  });
  it("is at least 1 when nothing is compared", () => {
    expect(barScale([compare(A, B, hh())])).toBe(1);
  });
});

describe("rankOf", () => {
  it("1 = lowest, ties share the rank, nulls are not ranked", () => {
    expect(rankOf(1, [3, 1, 2, null])).toEqual({ rank: 1, of: 3, tied: false });
    expect(rankOf(2, [2, 1, 2])).toEqual({ rank: 2, of: 3, tied: true });
    expect(rankOf(null, [1, 2])).toBeNull();
  });
  it("ranks the shipped data against the extract (no typed-in live values)", () => {
    const kom = KOMMUNER.map((k) => k.tax.KOM);
    const lowest = Math.min(...kom.filter((v): v is number => v !== null));
    const first = KOMMUNER.filter((k) => k.tax.KOM === lowest);
    for (const k of first) expect(rankOf(k.tax.KOM, kom)).toEqual({ rank: 1, of: 98, tied: first.length > 1 });
  });
});

describe("rankPlacement and stripPos", () => {
  it("places ties at the end they are closer to, so tied top values reach 1 and tied bottom values reach 0", () => {
    const topTie = [10, 20, 30, 30, 30];
    expect(rankPlacement(30, topTie)).toEqual({ rank: 3, fromTop: 1, of: 5, tied: true, side: "high", pos: 1 });
    expect(rankPlacement(20, topTie)).toEqual({ rank: 2, fromTop: 4, of: 5, tied: false, side: "low", pos: 0.25 });
    expect(rankPlacement(10, topTie)).toEqual({ rank: 1, fromTop: 5, of: 5, tied: false, side: "low", pos: 0 });

    const bottomTie = [10, 10, 10, 20, 30];
    expect(rankPlacement(10, bottomTie)).toEqual({ rank: 1, fromTop: 3, of: 5, tied: true, side: "low", pos: 0 });

    // A tie straddling the midpoint picks the end it is closer to (fromTop 3 < rank 4).
    const midTie = [1, 2, 3, 4, 4, 4, 5, 6];
    expect(rankPlacement(4, midTie)).toEqual({ rank: 4, fromTop: 3, of: 8, tied: true, side: "high", pos: 5 / 7 });

    // All values equal or single value: sits at 0.
    expect(rankPlacement(5, [5, 5, 5])).toEqual({ rank: 1, fromTop: 1, of: 3, tied: true, side: "low", pos: 0 });
    expect(stripPos(5, [5, 5, 5])).toBe(0);
    expect(rankPlacement(null, [1, 2])).toBeNull();
    expect(stripPos(null, [1, 2])).toBeNull();
  });

  it("places a reference figure strictly between its neighbours and on the dot when equal", () => {
    const xs = [24, 25, 25.1, 26];
    // 25.05 sits halfway between index 1 (25) and index 2 (25.1): pos = 1.5 / 3 = 0.5.
    const nat = stripPos(25.05, xs)!;
    expect(nat).toBeCloseTo(0.5, 6);
    expect(rankPlacement(25, xs)!.pos).toBeLessThan(nat);
    expect(rankPlacement(25.1, xs)!.pos).toBeGreaterThan(nat);
    // Exact match: dot and tick share the same slot.
    expect(stripPos(25.1, xs)).toBe(rankPlacement(25.1, xs)!.pos);
    // Clamped at both ends.
    expect(stripPos(20, xs)).toBe(0);
    expect(stripPos(30, xs)).toBe(1);
  });

  it("keeps strip dots strictly ordered against hele landet and endpoints across all 98 kommuner", () => {
    const series: [string, (a: Area) => number | null, boolean][] = [
      ["KOM", (a) => a.tax.KOM, true],
      ["KIRKE", (a) => a.tax.KIRKE, true],
      ["GRUND", (a) => a.tax.GRUND, true],
      ["F47", (a) => a.care.F47, true],
      ["F55", (a) => a.care.F55, true],
      ["F03+F58", (a) => (a.care.F03 !== null && a.care.F58 !== null ? a.care.F03 + a.care.F58 : null), false],
      ["F50+F59", (a) => (a.care.F50 !== null && a.care.F59 !== null ? a.care.F50 + a.care.F59 : null), false],
    ];
    for (const [name, get, hasNat] of series) {
      const all = KOMMUNER.map(get);
      const nv = hasNat ? get(NATIONAL) : null;
      const nPos = nv !== null ? stripPos(nv, all)! : null;
      for (const k of KOMMUNER) {
        const kv = get(k);
        if (kv === null) continue;
        const p = rankPlacement(kv, all)!;
        if (p.side === "low" && p.rank === 1) expect(p.pos, `${name} ${k.name} min`).toBe(0);
        if (p.side === "high" && p.fromTop === 1) expect(p.pos, `${name} ${k.name} max`).toBe(1);
        if (nv !== null && nPos !== null) {
          if (kv < nv) expect(p.pos, `${name} ${k.name} < national`).toBeLessThan(nPos);
          else if (kv > nv) expect(p.pos, `${name} ${k.name} > national`).toBeGreaterThan(nPos);
          else expect(p.pos, `${name} ${k.name} == national`).toBe(nPos);
        }
      }
    }
  });
});

// Live-data checks derive their expectations from the refreshed extract in data/statbank, so the weekly data
// refresh can correct a rate without a test edit. The fixed arithmetic above uses fixtures.
describe("real data: København vs Frederiksberg", () => {
  it("uses the PSKAT cells from data/statbank unchanged", () => {
    const c = compare(byCode("101")!, byCode("147")!, hh({ adults: [{ income: 500_000, church: false }] }));
    expect(c.lines[0].a.input).toBe(PSKAT.data["101"].KOM);
    expect(c.lines[0].b.input).toBe(PSKAT.data["147"].KOM);
    expect(c.lines[0].diff).toBeCloseTo((339_500 * (PSKAT.data["101"].KOM! - PSKAT.data["147"].KOM!)) / 100, 6);
  });
});
