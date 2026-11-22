// The 404 page offers the kommune a mistyped address meant. Every kommune must be found however its name is
// typed, and an address that is not a kommune must get no guess.
import { describe, expect, it } from "vitest";
import { KOMMUNER } from "@/lib/data";
import { looseKey, slugFromPath, suggestKommuner } from "@/lib/slug-match";

const REFS = KOMMUNER.map((k) => ({ name: k.name, slug: k.slug }));
const names = (path: string) => suggestKommuner(path, REFS).map((k) => k.name);
/** The name typed without Danish letters, one letter each: København → Kobenhavn. */
const ascii = (s: string) => s.replace(/æ/g, "a").replace(/ø/g, "o").replace(/å/g, "a").replace(/Æ/g, "A").replace(/Ø/g, "O").replace(/Å/g, "A");

describe("looseKey", () => {
  it("folds æ ø å, their spelled-out forms and plain letters to one key", () => {
    expect(looseKey("København")).toBe("kobenhavn");
    expect(looseKey("koebenhavn")).toBe("kobenhavn");
    expect(looseKey("Kobenhavn")).toBe("kobenhavn");
    expect(looseKey("Høje-Taastrup")).toBe(looseKey("hoje taastrup"));
    expect(looseKey("Århus")).toBe(looseKey("Aarhus"));
  });

  it("is unique for all 98 kommuner, so an exact match is never ambiguous", () => {
    expect(new Set(REFS.map((k) => looseKey(k.name))).size).toBe(98);
  });
});

describe("slugFromPath", () => {
  it("takes the last segment, decoded, without .html, a trailing slash or 'kommune'", () => {
    expect(slugFromPath("/kommune/K%C3%B8benhavn/")).toBe("kobenhavn");
    expect(slugFromPath("/kommune/aarhus-kommune")).toBe("arhus");
    expect(slugFromPath("/kommune/odense.html?x=1")).toBe("odense");
    expect(slugFromPath("/kommune/%E0%A4%A")).toBe("e0a4a");
  });
});

describe("suggestKommuner", () => {
  it("finds every kommune from its name with Danish letters, URL-encoded, without them, upper case and with 'Kommune'", () => {
    for (const k of KOMMUNER) {
      for (const typed of [
        `/kommune/${k.name}`,
        `/kommune/${encodeURIComponent(k.name)}`,
        `/kommune/${encodeURIComponent(ascii(k.name))}`,
        `/kommune/${k.slug.toUpperCase()}`,
        `/kommune/${k.slug}-kommune/`,
        `/${k.slug}`,
      ]) {
        expect(suggestKommuner(typed, REFS), typed).toEqual([{ name: k.name, slug: k.slug }]);
      }
    }
  });

  it("finds a kommune from the start of a double name", () => {
    expect(names("/kommune/lyngby")).toEqual(["Lyngby-Taarbæk"]);
    expect(names("/kommune/ringkobing")).toEqual(["Ringkøbing-Skjern"]);
    expect(names("/kommune/faaborg")).toEqual(["Faaborg-Midtfyn"]);
  });

  it("forgives a typo or a genitive s", () => {
    expect(names("/kommune/silkborg")).toEqual(["Silkeborg"]);
    expect(names("/kommune/koebenhavns-kommune")).toEqual(["København"]);
    expect(names("/kommune/arhuss")).toEqual(["Aarhus"]);
  });

  it("lists up to three when the start fits several, and guesses nothing when it fits more", () => {
    expect(names("/kommune/frederiks").sort()).toEqual(["Frederiksberg", "Frederikshavn", "Frederikssund"]);
    expect(names("/kommune/fre")).toEqual([]);
  });

  it("guesses nothing for an address that is not a kommune", () => {
    expect(names("/findes-ikke")).toEqual([]);
    expect(names("/kommune/")).toEqual([]);
    expect(names("/metode/abc")).toEqual([]);
    expect(names("/x")).toEqual([]);
  });
});
