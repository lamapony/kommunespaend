// Kommune page meta description: the kommune's own rates first, as the page renders them; missing cells left out.
import { describe, expect, it } from "vitest";
import { KOMMUNER, NATIONAL, SOURCES, type Area } from "@/lib/data";
import { pct, promille } from "@/lib/format";
import { kommuneDescription, rankText } from "@/lib/snippet";

const P = { tax: SOURCES.PSKAT.period, care: SOURCES.RES88.period, ratio: SOURCES.BOERN8.period };
const desc = (k: Area, all = KOMMUNER, nat = NATIONAL) => kommuneDescription(k, all, nat, P);

const area = (code: string, tax: [number | null, number | null, number | null]): Area => ({
  code,
  name: `K${code}`,
  slug: code,
  tax: { KOM: tax[0], KIRKE: tax[1], GRUND: tax[2] },
  care: { F47: null, F03: null, F50: null, F55: null, F58: null, F59: null },
  ratio: { "1": null, "2": null, "3": null },
});

describe("kommuneDescription (live extract)", () => {
  it("every kommune: rates and rank as the page shows them, the national rate, unique, and the key figures early", () => {
    const seen = new Set<string>();
    for (const k of KOMMUNER) {
      const d = desc(k);
      const rank = rankText(k.tax.KOM, KOMMUNER.map((a) => a.tax.KOM))!;
      const head = `${k.name} Kommune: kommuneskat ${P.tax} er ${pct(k.tax.KOM!)} mod ${pct(NATIONAL.tax.KOM!)} i hele landet, ${rank.text}.`;
      expect(d.startsWith(head), d).toBe(true);
      expect(d).toContain(`Kirkeskat ${pct(k.tax.KIRKE!)}, grundskyldspromille ${promille(k.tax.GRUND!)}.`);
      expect(d).toContain("Tal fra Danmarks Statistik.");
      // Search results cut the snippet near 155 characters: the kommuneskat sentence must fit before that.
      expect(head.length, head).toBeLessThanOrEqual(155);
      expect(seen.has(d)).toBe(false);
      seen.add(d);
    }
  });

  it("Aarhus reads as a sentence", () => {
    const aarhus = KOMMUNER.find((k) => k.code === "751")!;
    const rank = rankText(aarhus.tax.KOM, KOMMUNER.map((a) => a.tax.KOM))!.text;
    expect(desc(aarhus)).toBe(
      `Aarhus Kommune: kommuneskat ${P.tax} er ${pct(aarhus.tax.KOM!)} mod ${pct(NATIONAL.tax.KOM!)} i hele landet, ${rank}. ` +
        `Kirkeskat ${pct(aarhus.tax.KIRKE!)}, grundskyldspromille ${promille(aarhus.tax.GRUND!)}. ` +
        `Pris på dagpleje, vuggestue, børnehave og SFO ${P.care} og normering ${P.ratio}, sammenlignet med hele landet. Tal fra Danmarks Statistik.`,
    );
  });
});

describe("kommuneDescription (missing cells)", () => {
  const a = area("001", [24, 0.7, 6]);
  const b = area("002", [25, 0.8, 7]);
  const nat = area("000", [24.5, 0.75, 6.5]);

  it("a tie says so", () => {
    const c = area("003", [24, 0.9, 8]);
    expect(kommuneDescription(a, [a, b, c], nat, P)).toContain("1. laveste af 3 (delt plads).");
  });

  it("no national rate: the comparison is left out, not written as 0", () => {
    const d = kommuneDescription(a, [a, b], area("000", [null, null, null]), P);
    expect(d).toContain(`er ${pct(24)}, 1. laveste af 2.`);
    expect(d).not.toContain("hele landet,");
    expect(d).not.toMatch(/\b0,00\b/);
  });

  it("missing kirkeskat or grundskyld is left out of the sentence", () => {
    expect(kommuneDescription(area("001", [24, null, 6]), [a, b], nat, P)).toContain(`Grundskyldspromille ${promille(6)}.`);
    expect(kommuneDescription(area("001", [24, 0.7, null]), [a, b], nat, P)).toContain(`Kirkeskat ${pct(0.7)}. Pris`);
    const neither = kommuneDescription(area("001", [24, null, null]), [a, b], nat, P);
    expect(neither).not.toContain("Kirkeskat");
    expect(neither).not.toContain("‰");
  });

  it("missing kommuneskat: no rank and no kommuneskat figure", () => {
    const d = kommuneDescription(area("001", [null, 0.7, 6]), [a, b], nat, P);
    expect(d).toBe(
      `K001 Kommune: kirkeskat ${pct(0.7)}, grundskyldspromille ${promille(6)} ${P.tax}. ` +
        `Pris på dagpleje, vuggestue, børnehave og SFO ${P.care} og normering ${P.ratio}, sammenlignet med hele landet. Tal fra Danmarks Statistik.`,
    );
  });

  it("no tax cell at all: the old wording without figures", () => {
    const d = kommuneDescription(area("001", [null, null, null]), [a, b], nat, P);
    expect(d).toBe(
      `K001 Kommune: kommuneskat, kirkeskat og grundskyldspromille ${P.tax}, pris på dagpleje, vuggestue, børnehave og SFO ${P.care} og normering ${P.ratio}, sammenlignet med hele landet. Tal fra Danmarks Statistik.`,
    );
    expect(d).not.toMatch(/\d,\d\d/);
  });
});
