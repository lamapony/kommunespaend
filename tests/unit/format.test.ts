// The kroner parser must read the whole input as a Danish amount, or refuse it. It must never calculate from a
// different number than the one typed (review of #1: "500.000,00 kr." became 50.000.000, "-50.000" became positive).
import { describe, expect, it } from "vitest";
import { groupKr, krInvalidShown, parseKr, parseKrInput } from "@/lib/format";
import { krInvalidText } from "@/components/KrField";

describe("parseKr", () => {
  it.each([
    ["500000", 500_000],
    ["500.000", 500_000],
    ["500 000", 500_000],
    ["500 000", 500_000],
    ["500.000,00 kr.", 500_000],
    ["500.000,50", 500_000.5],
    ["1.500.000 kr", 1_500_000],
    ["  480.000 DKK ", 480_000],
    ["0", 0],
    // The Danish whole-kroner mark and the currency in front, as on payslips, contracts and job ads.
    ["480.000,-", 480_000],
    ["480.000,--", 480_000],
    ["480.000,\u2014", 480_000],
    ["480.000,- kr.", 480_000],
    ["kr. 480.000", 480_000],
    ["kr. 480.000,-", 480_000],
    ["Kr 480000", 480_000],
    ["DKK 480.000,00", 480_000],
    ["kr.1.500.000,-", 1_500_000],
    // Millions, as a home price or a grundværdi is often written.
    ["1,5 mio.", 1_500_000],
    ["1,5 mio", 1_500_000],
    ["1,5mio.", 1_500_000],
    ["2 mio. kr.", 2_000_000],
    ["kr. 1,25 mio.", 1_250_000],
    ["0,8 Mio.", 800_000],
    ["1,05 millioner", 1_050_000],
    ["1 million", 1_000_000],
    ["1,5\u00a0mio.", 1_500_000],
  ])("%j → %d", (input, value) => {
    expect(parseKrInput(input)).toEqual({ kind: "ok", value });
    expect(parseKr(input)).toBe(value);
  });

  it.each(["-50.000", "−50.000", "500,000.00", "500,000", "1.5", "50.00", "5OO.000", "500.000,001", "12 34", "kr.", "abc", "1e6", "+500000", "2.000.000.000",
    // A dash is only the whole-kroner mark right after the comma, and the currency stays a word on its own.
    "480.000,-5", "480.000-", "480.000,---", "480.000,-x", "kr. -50.000", "kr. kr. 480.000", "dkk", "480kr.000",
    // Millions take a Danish decimal comma and at most two decimals; nothing else is guessed at.
    "1.5 mio.", "1,234 mio.", "500,000 mio.", "1.500.000 mio.", "-1,5 mio.", "mio.", "1,5 mia.", "1,5 mio. mio.", "1000 mio."])(
    "%j is invalid and gives no number",
    (input) => {
      expect(parseKrInput(input)).toEqual({ kind: "invalid" });
      expect(parseKr(input)).toBeNull();
    },
  );

  it("empty or blank is empty, not 0", () => {
    expect(parseKrInput("")).toEqual({ kind: "empty" });
    expect(parseKrInput("   ")).toEqual({ kind: "empty" });
    expect(parseKr("")).toBeNull();
  });
});

describe("groupKr", () => {
  it("formats valid amounts and leaves invalid input as typed", () => {
    expect(groupKr("520000")).toBe("520.000");
    expect(groupKr("500.000,00 kr.")).toBe("500.000");
    expect(groupKr("500000,5")).toBe("500.000,5");
    expect(groupKr("")).toBe("");
    expect(groupKr("-50.000")).toBe("-50.000");
    expect(groupKr("kr. 480.000,-")).toBe("480.000");
    expect(groupKr("480000,-")).toBe("480.000");
    expect(groupKr("1,5 mio.")).toBe("1.500.000");
  });
});

describe("krInvalidShown", () => {
  it("flags text that can never become an amount while typing, before blur", () => {
    for (const t of ["-", "-50.000", "500,000", "abc", "1.5000"]) expect(krInvalidShown(t, false), t).toBe(true);
  });
  it("does not nag a half-typed amount until the field is left", () => {
    // Review of #2: "500 DK" flashed the error although one more "K" makes it valid.
    for (const t of ["500.0", "500.", "500.000,", "1 2", "500 k", "500 D", "500 DK", "500 dk", "480.000 Dk"]) {
      expect(krInvalidShown(t, false), t).toBe(false);
      expect(krInvalidShown(t, true), t).toBe(true);
    }
  });
  it("does not nag a million word before it is typed in full", () => {
    for (const t of ["1,5 m", "1,5 mi", "1,5 M", "1,5 mill", "1,5 millio", "2 mio. k"]) {
      expect(krInvalidShown(t, false), t).toBe(false);
      expect(krInvalidShown(t, true), t).toBe(true);
    }
  });
  it("never flags a valid or empty field", () => {
    for (const t of ["", "500.000", "500.000,00 kr.", "480.000,-", "kr. 480.000,-"]) expect(krInvalidShown(t, true), t).toBe(false);
  });
  it("does not nag a currency typed in front before the digits come", () => {
    for (const t of ["k", "kr", "kr.", "kr. ", "D", "DK", "DKK", "DKK "]) {
      expect(krInvalidShown(t, false), t).toBe(false);
      expect(krInvalidShown(t, true), t).toBe(true);
    }
  });
});

describe("krInvalidText", () => {
  it("calls a minus in front negative, and a dash anywhere else unreadable", () => {
    expect(krInvalidText("-50.000", "480.000")).toMatch(/^Beløbet kan ikke være negativt\./);
    expect(krInvalidText("kr. -50.000", "480.000")).toMatch(/^Beløbet kan ikke være negativt\./);
    expect(krInvalidText("480.000,-x", "480.000")).toMatch(/^Det kan ikke læses som et beløb\./);
    expect(krInvalidText("400-500.000", "480.000")).toMatch(/^Det kan ikke læses som et beløb\./);
  });
});
