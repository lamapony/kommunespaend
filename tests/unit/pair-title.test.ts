import { describe, expect, it } from "vitest";
import { pairTitle } from "@/lib/pair-title";
import { HOME_TITLE, SITE_NAME } from "@/lib/site";

describe("pairTitle", () => {
  it("names both kommuner, A first", () => {
    expect(pairTitle({ code: "461", name: "Odense" }, { code: "751", name: "Aarhus" })).toBe("Odense eller Aarhus: forskel om året | Kommunespænd");
  });
  it("falls back to the home title when the same kommune is on both sides", () => {
    expect(pairTitle({ code: "101", name: "København" }, { code: "101", name: "København" })).toBe(`${HOME_TITLE} | ${SITE_NAME}`);
  });
});
