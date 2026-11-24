import { describe, expect, it } from "vitest";
import { filterOptions, openIndex } from "@/components/KommuneCombobox";

const OPTIONS = [
  { code: "165", name: "Albertslund" },
  { code: "201", name: "Allerød" },
  { code: "101", name: "København" },
  { code: "147", name: "Frederiksberg" },
];

describe("openIndex", () => {
  it("opens on the chosen kommune, not on the first name", () => {
    expect(openIndex(OPTIONS, "101")).toBe(2);
    expect(openIndex(OPTIONS, "147")).toBe(3);
  });

  it("falls back to the first option when nothing is chosen or the choice is filtered out", () => {
    expect(openIndex(OPTIONS, null)).toBe(0);
    expect(openIndex(filterOptions(OPTIONS, "al"), "101")).toBe(0);
  });
});
