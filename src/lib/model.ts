// Household cost model: the yearly kroner difference between two kommuner in the costs that depend on the kommune.
// Pure functions, no I/O. Documented with hand-computed cases in docs/MODEL.md and tested in tests/unit/model.test.ts.
//
// What it does NOT do (on purpose, see docs/MODEL.md "Kendte begrænsninger"): skatteloft/mellemskat interaction,
// søskendetilskud, fripladstilskud, private institutions, stigningsbegrænsning and skatterabat on grundskyld,
// any computed 2027 price.

import type { Area, CareCode, Cell, TableId, TaxCode } from "./data";
import {
  AM_BIDRAG,
  BESKAEFTIGELSESFRADRAG_MAX,
  BESKAEFTIGELSESFRADRAG_PCT,
  GRUNDSKYLD_BASE_ANDEL,
  JOBFRADRAG_BUND,
  JOBFRADRAG_MAX,
  JOBFRADRAG_PCT,
  PERSONFRADRAG,
} from "./constants";

export type CareType = "none" | "dagpleje" | "vuggestue" | "boernehave" | "sfo";

export const CARE_TYPES: { id: CareType; label: string; age: string; code: CareCode | null; lunch: CareCode | null }[] = [
  { id: "none", label: "Ingen pasning", age: "", code: null, lunch: null },
  { id: "dagpleje", label: "Dagpleje", age: "0-2 år", code: "F47", lunch: null },
  { id: "vuggestue", label: "Vuggestue", age: "0-2 år", code: "F03", lunch: "F58" },
  { id: "boernehave", label: "Børnehave", age: "3-5 år", code: "F50", lunch: "F59" },
  { id: "sfo", label: "SFO", age: "6-9 år", code: "F55", lunch: null },
];

export type Adult = {
  /** Yearly amount in kr. Gross pay (default) or skattepligtig indkomst (advanced mode). */
  income: number;
  church: boolean;
};

export type Household = {
  incomeKind: "gross" | "taxable";
  adults: Adult[];
  children: CareType[];
  /** Optional land value (grundværdi) in kr. for the land-tax line. */
  landValue: number | null;
};

export type TaxBase = {
  gross: number;
  amBidrag: number;
  personligIndkomst: number;
  beskaeftigelsesfradrag: number;
  jobfradrag: number;
  skattepligtig: number;
  /** Skattepligtig indkomst minus personfradrag, never below 0. Kommune- and kirkeskat are charged on this. */
  kommunalBase: number;
};

const pct = (c: { value: number }) => c.value / 100;

/**
 * Gross yearly wage → municipal tax base, 2026 rules. Assumes all income is wage income (AM-pligtig), no own
 * pension contribution, no ATP, and no other ligningsmæssige fradrag (transport, union, interest).
 */
export function taxBaseFromGross(gross: number): TaxBase {
  const g = Math.max(0, gross);
  const amBidrag = g * pct(AM_BIDRAG);
  const personligIndkomst = g - amBidrag;
  const beskaeftigelsesfradrag = Math.min(g * pct(BESKAEFTIGELSESFRADRAG_PCT), BESKAEFTIGELSESFRADRAG_MAX.value);
  const jobfradrag = Math.min(Math.max(0, g - JOBFRADRAG_BUND.value) * pct(JOBFRADRAG_PCT), JOBFRADRAG_MAX.value);
  const skattepligtig = personligIndkomst - beskaeftigelsesfradrag - jobfradrag;
  return {
    gross: g,
    amBidrag,
    personligIndkomst,
    beskaeftigelsesfradrag,
    jobfradrag,
    skattepligtig,
    kommunalBase: Math.max(0, skattepligtig - PERSONFRADRAG.value),
  };
}

/** Advanced mode: the user enters skattepligtig indkomst directly. */
export function taxBaseFromTaxable(taxable: number): Pick<TaxBase, "skattepligtig" | "kommunalBase"> {
  const s = Math.max(0, taxable);
  return { skattepligtig: s, kommunalBase: Math.max(0, s - PERSONFRADRAG.value) };
}

export function kommunalBase(h: Household, adult: Adult): number {
  return h.incomeKind === "taxable" ? taxBaseFromTaxable(adult.income).kommunalBase : taxBaseFromGross(adult.income).kommunalBase;
}

/** Status of one kommune's side of a line. */
export type SideStatus = "ok" | "included" | "missing";

export type Side = {
  /** The published input cell (rate in %, promille, or kr per year), exactly as in the data. */
  input: Cell;
  /** Yearly kroner for this household in this kommune; null when the input is missing. */
  kr: number | null;
  status: SideStatus;
};

export type LineKind = "kommuneskat" | "kirkeskat" | "pasning" | "frokost" | "grundskyld";

export type Line = {
  id: string;
  kind: LineKind;
  label: string;
  detail?: string;
  table: TableId;
  series: string;
  a: Side;
  b: Side;
  /** a.kr - b.kr; positive means kommune A costs more. Null when either side is missing. */
  diff: number | null;
  /** Part of the total only when both sides have a published figure that prices the same thing. */
  inTotal: boolean;
  /**
   * Set when both sides publish a figure but the figures do not price the same service, so the line is left out of
   * the total. "lunch-unlike": lunch is included in one kommune's takst (RES88 0), while the other kommune does
   * not publish its lunch rate, so one takst includes lunch and the other may not.
   */
  unlike?: "lunch-unlike";
};

export type Comparison = {
  lines: Line[];
  /** Sum of diff over lines in the total. Positive: A costs more per year. */
  total: number;
  totalA: number;
  totalB: number;
  excluded: Line[];
};

function side(input: Cell, kr: (v: number) => number, zeroMeansIncluded = false): Side {
  if (input === null) return { input, kr: null, status: "missing" };
  if (zeroMeansIncluded && input === 0) return { input, kr: 0, status: "included" };
  return { input, kr: kr(input), status: "ok" };
}

function line(base: Omit<Line, "diff" | "inTotal" | "a" | "b">, a: Side, b: Side): Line {
  const both = a.kr !== null && b.kr !== null;
  return { ...base, a, b, diff: both ? (a.kr as number) - (b.kr as number) : null, inTotal: both };
}

const rate = (area: Area, code: TaxCode) => area.tax[code];

export function compare(a: Area, b: Area, h: Household): Comparison {
  const lines: Line[] = [];
  const adults = h.adults.filter((x) => Number.isFinite(x.income) && x.income > 0);
  const bases = adults.map((x) => kommunalBase(h, x));
  const sumBase = bases.reduce((s, v) => s + v, 0);

  if (adults.length) {
    lines.push(
      line(
        { id: "kommuneskat", kind: "kommuneskat", label: "Kommuneskat", table: "PSKAT", series: "KOM" },
        side(rate(a, "KOM"), (r) => (sumBase * r) / 100),
        side(rate(b, "KOM"), (r) => (sumBase * r) / 100),
      ),
    );
    const churchBase = adults.reduce((s, x, i) => (x.church ? s + bases[i] : s), 0);
    if (adults.some((x) => x.church)) {
      lines.push(
        line(
          { id: "kirkeskat", kind: "kirkeskat", label: "Kirkeskat", table: "PSKAT", series: "KIRKE" },
          side(rate(a, "KIRKE"), (r) => (churchBase * r) / 100),
          side(rate(b, "KIRKE"), (r) => (churchBase * r) / 100),
        ),
      );
    }
  }

  h.children.forEach((care, i) => {
    const type = CARE_TYPES.find((c) => c.id === care);
    if (!type || !type.code) return;
    const n = i + 1;
    const careA = side(a.care[type.code], (v) => v);
    const careB = side(b.care[type.code], (v) => v);
    const careLine = line(
      { id: `barn${n}-pasning`, kind: "pasning", label: `Barn ${n}: ${type.label.toLowerCase()}`, detail: type.age, table: "RES88", series: type.code },
      careA,
      careB,
    );
    if (!type.lunch) {
      lines.push(careLine);
      return;
    }
    // Lunch only means something where the care type exists. If the care rate is missing, so is the lunch line.
    const la = careA.status === "missing" ? { input: a.care[type.lunch], kr: null, status: "missing" as const } : side(a.care[type.lunch], (v) => v, true);
    const lb = careB.status === "missing" ? { input: b.care[type.lunch], kr: null, status: "missing" as const } : side(b.care[type.lunch], (v) => v, true);
    // Lunch included in one takst, lunch rate not published in the other: the two takster do not price the same
    // thing, so neither "takst + frokost" nor "kun takst" is like with like. The child stays out of the total.
    const unlike = careLine.inTotal && ((la.status === "included" && lb.status === "missing") || (la.status === "missing" && lb.status === "included"));
    lines.push(unlike ? { ...careLine, diff: null, inTotal: false, unlike: "lunch-unlike" } : careLine);
    lines.push(line({ id: `barn${n}-frokost`, kind: "frokost", label: `Barn ${n}: frokost`, table: "RES88", series: type.lunch }, la, lb));
  });

  if (h.landValue !== null && Number.isFinite(h.landValue) && h.landValue > 0) {
    const base = h.landValue * GRUNDSKYLD_BASE_ANDEL.value;
    lines.push(
      line(
        { id: "grundskyld", kind: "grundskyld", label: "Grundskyld", detail: "for en ny køber, vejledende", table: "PSKAT", series: "GRUND" },
        side(rate(a, "GRUND"), (p) => (base * p) / 1000),
        side(rate(b, "GRUND"), (p) => (base * p) / 1000),
      ),
    );
  }

  const inTotal = lines.filter((l) => l.inTotal);
  return {
    lines,
    total: inTotal.reduce((s, l) => s + (l.diff as number), 0),
    totalA: inTotal.reduce((s, l) => s + (l.a.kr as number), 0),
    totalB: inTotal.reduce((s, l) => s + (l.b.kr as number), 0),
    excluded: lines.filter((l) => !l.inTotal),
  };
}

/** The lunch line that belongs to a child's care line, if the care type has a separate lunch rate. */
export function lunchFor(c: Comparison, care: Line): Line | undefined {
  return c.lines.find((x) => x.id === care.id.replace(/-pasning$/, "-frokost"));
}

/**
 * The difference the screen shows for one row: a tax or land line as is; a child's care line together with its
 * lunch line when the lunch is in the total (takst + frokost on both sides). Null when the row is not compared.
 */
export function shownDiff(c: Comparison, l: Line): number | null {
  return l.kind === "pasning" ? rowDiff(l, lunchFor(c, l)) : l.diff;
}

/** A child's row: the care difference plus the lunch difference when the lunch is in the total. */
export function rowDiff(care: Line, lunch: Line | undefined): number | null {
  if (care.diff === null) return null;
  return care.diff + (lunch?.inTotal ? (lunch.diff as number) : 0);
}

/** One bar scale for all rows on screen, from the differences the rows actually show (lunch lines are not rows). */
export function barScale(cs: Comparison[]): number {
  return Math.max(1, ...cs.flatMap((c) => c.lines.filter((l) => l.kind !== "frokost").map((l) => Math.abs(shownDiff(c, l) ?? 0))));
}

/** Rank among all kommuner, 1 = lowest. Ties share the rank ("delt"). Null values are not ranked. */
export function rankOf(value: Cell, all: Cell[]): { rank: number; of: number; tied: boolean } | null {
  if (value === null) return null;
  const nums = all.filter((v): v is number => v !== null);
  const rank = nums.filter((v) => v < value).length + 1;
  const tied = nums.filter((v) => v === value).length > 1;
  return { rank, of: nums.length, tied };
}

export type RankPlacement = {
  /** 1-based rank from lowest (1 = lowest). */
  rank: number;
  /** 1-based rank from highest (1 = highest). */
  fromTop: number;
  of: number;
  tied: boolean;
  /** Which end of the distribution the value is closer to ("low" = laveste, "high" = højeste). */
  side: "low" | "high";
  /** 0..1 position on the lavest-højest strip, matching the stated side so ties at the top reach 1. */
  pos: number;
};

/**
 * Placement of a kommune's figure on the lavest-højest strip. Ties pick the end they are closer to ("low" when
 * rank <= fromTop, else "high") and sit at that rank's slot, so "1. højeste (delt plads)" sits at the right edge
 * instead of short of it, and higher-ranked rows never sit to the left of lower-ranked rows on the same card.
 */
export function rankPlacement(value: Cell, all: Cell[]): RankPlacement | null {
  const r = rankOf(value, all);
  if (r === null || value === null) return null;
  const nums = all.filter((v): v is number => v !== null);
  const fromTop = nums.filter((v) => v > value).length + 1;
  const side: "low" | "high" = r.rank <= fromTop ? "low" : "high";
  const pos = r.of > 1 ? (side === "low" ? r.rank - 1 : r.of - fromTop) / (r.of - 1) : 0;
  return { rank: r.rank, fromTop, of: r.of, tied: r.tied, side, pos };
}

/**
 * Where a reference figure (e.g. hele landet) sits on the same lavest-højest strip as the kommuner. Matches a
 * kommune's dot when equal, and interpolates between the two neighbouring sorted values when strictly between them
 * so a kommune above hele landet never lands on top of the national tick.
 */
export function stripPos(value: Cell, all: Cell[]): number | null {
  const nums = all.filter((v): v is number => v !== null).sort((a, b) => a - b);
  if (value === null || nums.length < 2) return null;
  if (nums[0] === nums[nums.length - 1] || value <= nums[0]) return 0;
  if (value >= nums[nums.length - 1]) return 1;
  const less = nums.filter((v) => v < value).length;
  const same = nums.filter((v) => v === value).length;
  if (same > 0) {
    const more = nums.length - less - same;
    return (less <= more ? less : less + same - 1) / (nums.length - 1);
  }
  const lo = nums[less - 1];
  const hi = nums[less];
  return (less - 1 + (value - lo) / (hi - lo)) / (nums.length - 1);
}
