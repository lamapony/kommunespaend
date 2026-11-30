import { describe, expect, it } from "vitest";
import { kommuneFinding } from "../../src/lib/kommune-finding";

describe("kommune finding", () => {
  it.each([
    [23.39, 25.049, "under", "1,66"],
    [26.3, 25.049, "over", "1,25"],
  ])("compares the published rate %s with %s in percentage points", (rate, national, relation, difference) => {
    const result = kommuneFinding("Testby", rate, national, "2026");
    expect(result.heading).toBe(`Testby: kommuneskat ${relation} hele landet`);
    expect(result.detail).toContain(`${difference} procentpoint`);
    expect(result.detail).toContain("2026");
  });

  it("reports equal rates without a cheaper claim", () => {
    expect(kommuneFinding("Testby", 25, 25, "2026")).toEqual({
      heading: "Testby: kommuneskat lig med hele landet",
      detail: "Kommuneskat 2026 er 25,00 % mod 25,00 % for hele landet.",
    });
  });

  it("does not replace a missing kommune rate with zero", () => {
    expect(kommuneFinding("Testby", null, 25, "2026")).toEqual({
      heading: "Testby: no data for kommuneskat",
      detail: "Kommuneskat 2026 er ikke offentliggjort for Testby.",
    });
  });

  it("does not infer a comparison when the country rate is missing", () => {
    expect(kommuneFinding("Testby", 25, null, "2026")).toEqual({
      heading: "Testby: kommuneskat 25,00 %",
      detail: "Kommuneskat 2026 er 25,00 %. Hele landet: no data.",
    });
  });

  it("preserves a published zero", () => {
    expect(kommuneFinding("Testby", 0, 0, "2026").heading).toContain("lig med");
    expect(kommuneFinding("Testby", 0, null, "2026").detail).toContain("0,00 %");
  });
});
