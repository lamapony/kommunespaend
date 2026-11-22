import { describe, expect, it } from "vitest";
import { KOMMUNER } from "@/lib/data";
import { aliasFor, filterOptions } from "@/components/KommuneCombobox";

const OPTIONS = KOMMUNER.map((k) => ({ code: k.code, name: k.name }));
const first = (q: string) => filterOptions(OPTIONS, q)[0]?.name;

// The matching on main before this change, kept here to prove the new matching only widens.
const oldFold = (s: string) =>
  s.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "o").replace(/å/g, "aa").normalize("NFD").replace(/[̀-ͯ]/g, "");
const oldFilter = (q: string) => {
  const f = oldFold(q.trim());
  if (!f) return OPTIONS;
  return OPTIONS.filter((o) => oldFold(o.name).includes(f));
};

describe("kommune search: the spellings people type find the kommune", () => {
  it("a space or a hyphen between the two words", () => {
    expect(first("Høje Taastrup")).toBe("Høje-Taastrup");
    expect(first("Hoeje-Taastrup")).toBe("Høje-Taastrup");
    expect(first("Lyngby Taarbæk")).toBe("Lyngby-Taarbæk");
    expect(first("Ringkøbing Skjern")).toBe("Ringkøbing-Skjern");
    expect(first("Ikast Brande")).toBe("Ikast-Brande");
    expect(first("Faaborg Midtfyn")).toBe("Faaborg-Midtfyn");
  });

  it("ø written as oe or o, å written as aa or a", () => {
    expect(first("Koege")).toBe("Køge");
    expect(first("Fanoe")).toBe("Fanø");
    expect(first("Hoersholm")).toBe("Hørsholm");
    expect(first("Koebenhavn")).toBe("København");
    expect(first("Tarnby")).toBe("Tårnby");
    expect(first("Faborg")).toBe("Faaborg-Midtfyn");
    expect(first("Århus")).toBe("Aarhus");
    expect(first("Arhus")).toBe("Aarhus");
    expect(first("Åbenrå")).toBe("Aabenraa");
  });

  it("the word Kommune after the name, also half typed", () => {
    expect(first("Gentofte Kommune")).toBe("Gentofte");
    expect(first("Gentofte Kom")).toBe("Gentofte");
    expect(first("Københavns Kommune")).toBe("København");
    expect(first("Assens Kommune")).toBe("Assens");
    expect(first("Aarhus Kommune")).toBe("Aarhus");
    expect(first("København Kommunen")).toBe("København");
    expect(first("Aarhus Municipality")).toBe("Aarhus");
  });

  it("the English name and the short form, with the alias shown next to the name", () => {
    expect(first("Copenhagen")).toBe("København");
    expect(first("cop")).toBe("København");
    expect(first("Kbh")).toBe("København");
    expect(first("Elsinore")).toBe("Helsingør");
    const kbh = OPTIONS.find((o) => o.name === "København")!;
    expect(aliasFor(kbh, "Copen")).toBe("Copenhagen");
    expect(aliasFor(kbh, "Køb")).toBeNull(); // matched by its own name: no alias shown
  });

  it("names that start with the text still come before aliases and before names that only contain it", () => {
    const r = filterOptions(OPTIONS, "k").map((o) => o.name);
    expect(r.slice(0, 3)).toEqual(OPTIONS.filter((o) => o.name.startsWith("K")).map((o) => o.name).slice(0, 3));
    expect(filterOptions(OPTIONS, "")).toEqual(OPTIONS);
  });

  it("only widens: every kommune any prefix of a name found before is still found", () => {
    for (const { name } of OPTIONS) {
      for (let n = 1; n <= name.length; n++) {
        const q = name.slice(0, n);
        const now = new Set(filterOptions(OPTIONS, q).map((o) => o.code));
        for (const o of oldFilter(q)) expect(now.has(o.code), `${q} → ${o.name}`).toBe(true);
      }
    }
  });

  it("every kommune is still found by its own name, first", () => {
    for (const { name } of OPTIONS) expect(first(name)).toBe(name);
  });

  it("text that names no kommune finds nothing", () => {
    expect(filterOptions(OPTIONS, "xyz")).toEqual([]);
    expect(filterOptions(OPTIONS, "Hellerup")).toEqual([]);
  });
});
