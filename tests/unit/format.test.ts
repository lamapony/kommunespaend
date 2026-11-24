// The kroner parser must read the whole input as a Danish amount, or refuse it. It must never calculate from a
// different number than the one typed (review of #1: "500.000,00 kr." became 50.000.000, "-50.000" became positive).
import { describe, expect, it } from "vitest";
import { groupKr, krInvalidShown, monthlyText, parseKr, parseKrInput } from "@/lib/format";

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
  ])("%j → %d", (input, value) => {
    expect(parseKrInput(input)).toEqual({ kind: "ok", value });
    expect(parseKr(input)).toBe(value);
  });

  it.each(["-50.000", "−50.000", "500,000.00", "500,000", "1.5", "50.00", "5OO.000", "500.000,001", "12 34", "kr.", "abc", "1e6", "+500000", "2.000.000.000"])(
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
  it("never flags a valid or empty field", () => {
    for (const t of ["", "500.000", "500.000,00 kr."]) expect(krInvalidShown(t, true), t).toBe(false);
  });
});

describe("monthlyText", () => {
  it("divides the shown yearly kroner by 12 and rounds to whole kroner", () => {
    expect(monthlyText(3488)).toBe("Det er i snit 291 kr. om måneden.");
    expect(monthlyText(-3488)).toBe("Det er i snit 291 kr. om måneden.");
    expect(monthlyText(12_000)).toBe("Det er i snit 1.000 kr. om måneden.");
    // From the whole kroner on screen: 17,5 is shown as 18 kr., and 18 / 12 = 1,5 rounds to 2.
    expect(monthlyText(17.5)).toBe("Det er i snit 2 kr. om måneden.");
  });

  it("never says 0 kr. a month for a small yearly difference", () => {
    expect(monthlyText(5)).toBe("Det er under 1 kr. om måneden.");
    expect(monthlyText(6)).toBe("Det er i snit 1 kr. om måneden.");
  });
});
