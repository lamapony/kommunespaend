import { describe, expect, it } from "vitest";
import { dataRequest, isKommuneCode, parseCell, parseCsv } from "../../scripts/lib/statbank.mjs";

describe("parseCell", () => {
  it("keeps '..' as missing, never 0", () => {
    expect(parseCell("..")).toBeNull();
    expect(parseCell("")).toBeNull();
  });
  it("keeps a published 0 as 0 (RES88 lunch: included in the ordinary rate)", () => {
    expect(parseCell("0")).toBe(0);
    expect(parseCell("0,0")).toBe(0);
    expect(parseCell("0,00")).toBe(0);
  });
  it("reads the Danish decimal comma", () => {
    expect(parseCell("23,39")).toBe(23.39);
    expect(parseCell("0,80")).toBe(0.8);
    expect(parseCell("49140")).toBe(49140);
  });
  it("throws on garbage instead of guessing", () => {
    expect(() => parseCell("abc")).toThrow();
  });
});

describe("parseCsv", () => {
  // Shape of a real RES88 extract (BOM, semicolons, Code presentation), cells as published on 18 Nov 2026.
  const csv = "﻿OMRÅDE;INSTITUTION;TID;INDHOLD\r\n000;F58;2026;..\r\n101;F58;2026;8808\r\n563;F47;2026;..\r\n563;F58;2026;0\r\n";
  it("maps area × series to number | null and counts missing", () => {
    const { data, stats } = parseCsv(csv, { area: "OMRÅDE", series: "INSTITUTION" });
    expect(data["000"].F58).toBeNull();
    expect(data["101"].F58).toBe(8808);
    expect(data["563"].F47).toBeNull();
    expect(data["563"].F58).toBe(0);
    expect(stats).toEqual({ cells: 4, present: 2, missing: 2 });
  });
  it("rejects an unexpected header", () => {
    expect(() => parseCsv("A;B;C\n1;2;3", { area: "OMRÅDE", series: "INSTITUTION" })).toThrow(/header/);
  });
});

describe("request helpers", () => {
  it("asks for all areas and series of one period as Danish CSV", () => {
    const body = dataRequest({ id: "BOERN8", area: "KOMMUNEDK", series: "PASKAT" }, "2025");
    expect(body).toMatchObject({ table: "BOERN8", format: "CSV", lang: "da" });
    expect(body.variables).toEqual([
      { code: "KOMMUNEDK", values: ["*"] },
      { code: "PASKAT", values: ["*"] },
      { code: "Tid", values: ["2025"] },
    ]);
  });
  it("recognises kommune codes", () => {
    expect(isKommuneCode("101")).toBe(true);
    expect(isKommuneCode("000")).toBe(false);
    expect(isKommuneCode("084")).toBe(false);
  });
});
