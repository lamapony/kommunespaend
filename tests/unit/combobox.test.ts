import { describe, expect, it } from "vitest";
import { KOMMUNER } from "@/lib/data";
import { filterOptions, namedBy } from "@/components/KommuneCombobox";

const OPTIONS = KOMMUNER.map((k) => ({ code: k.code, name: k.name }));
const code = (name: string) => OPTIONS.find((o) => o.name === name)!.code;

describe("namedBy: what a typed text picks when the field is left", () => {
  it("picks a name typed in full, in any case and without Danish letters", () => {
    for (const name of OPTIONS.map((o) => o.name)) expect(namedBy(OPTIONS, name)?.code).toBe(code(name));
    expect(namedBy(OPTIONS, "odense")?.name).toBe("Odense");
    expect(namedBy(OPTIONS, "  Fanø ")?.name).toBe("Fanø");
    expect(namedBy(OPTIONS, "fano")?.name).toBe("Fanø");
    expect(namedBy(OPTIONS, "koge")?.name).toBe("Køge");
  });

  it("picks the only match of a partial name", () => {
    const q = "odens";
    expect(filterOptions(OPTIONS, q)).toHaveLength(1);
    expect(namedBy(OPTIONS, q)?.name).toBe("Odense");
  });

  it("never guesses: empty, ambiguous or unknown text picks nothing", () => {
    expect(namedBy(OPTIONS, "")).toBeNull();
    expect(namedBy(OPTIONS, "   ")).toBeNull();
    expect(filterOptions(OPTIONS, "ho").length).toBeGreaterThan(1);
    expect(namedBy(OPTIONS, "ho")).toBeNull();
    expect(namedBy(OPTIONS, "xyz")).toBeNull();
  });
});
