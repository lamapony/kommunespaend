import { describe, expect, it } from "vitest";
import { dataRequest, describe as describeTable, isKommuneCode, parseCell, parseCsv, parseRulesYear, selectPeriod } from "../../scripts/lib/statbank.mjs";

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
  it.each([
    "101;F58;2026", // Truncated, not an explicitly empty value cell.
    "101;F58;2026;8808;extra",
    ";F58;2026;8808",
    "101;;2026;8808",
    "101;F58;2026;8808\n\n563;F58;2026;0",
  ])("rejects malformed rows instead of fabricating missing data: %s", (rows) => {
    expect(() => parseCsv(`OMRÅDE;INSTITUTION;TID;INDHOLD\n${rows}`, { area: "OMRÅDE", series: "INSTITUTION" }))
      .toThrow(/CSV row \d+/);
  });
  it.each(["8808", "0", "..", ""])("rejects duplicate cells even when the first value is '%s'", (first) => {
    const duplicate = `OMRÅDE;INSTITUTION;TID;INDHOLD\n101;F58;2026;${first}\n101;F58;2026;0`;
    expect(() => parseCsv(duplicate, { area: "OMRÅDE", series: "INSTITUTION" }))
      .toThrow(/Duplicate CSV cell.*101.*F58/);
  });
  it("preserves an explicitly empty value cell as missing", () => {
    expect(parseCsv("OMRÅDE;INSTITUTION;TID;INDHOLD\n101;F58;2026;", { area: "OMRÅDE", series: "INSTITUTION" }))
      .toEqual({ data: { "101": { F58: null } }, stats: { cells: 1, present: 0, missing: 1 } });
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
  it("recognises kommune codes and every region in the 08x series", () => {
    expect(isKommuneCode("101")).toBe(true);
    expect(isKommuneCode("000")).toBe(false);
    expect(isKommuneCode("084")).toBe(false);
    // Region Østdanmark, added with the 2027 tables. 081-085 was not a durable list.
    expect(isKommuneCode("086")).toBe(false);
  });
});

describe("selectPeriod", () => {
  const tid = (...ids: string[]) => ids.map((id) => ({ id }));

  it("stays on the verified rules year when StatBank has already published the next one", () => {
    expect(selectPeriod(tid("2007", "2026", "2027"), "2026")).toBe("2026");
  });

  it("uses the latest published period the rules still cover when the table lags", () => {
    expect(selectPeriod(tid("2023", "2024", "2025"), "2026")).toBe("2025");
  });

  it("follows RULES_YEAR once that period exists", () => {
    expect(selectPeriod(tid("2026", "2027", "2028"), "2027")).toBe("2027");
  });

  it("does not depend on tableinfo order", () => {
    expect(selectPeriod(tid("2027", "2025", "2026"), "2026")).toBe("2026");
  });

  it("refuses a table that has nothing at or before the rules year", () => {
    expect(() => selectPeriod(tid("2027"), "2026")).toThrow(/RULES_YEAR 2026/);
  });

  it("reads RULES_YEAR from constants.ts and describe uses it instead of the newest Tid value", () => {
    const source = 'export const RULES_YEAR = 2026;\n  year: 2026,\n';
    expect(parseRulesYear(source)).toBe("2026");
    const info = {
      variables: [
        { id: "Tid", values: [{ id: "2026" }, { id: "2027" }] },
        { id: "OMRÅDE", values: [{ id: "000", text: "Hele landet" }, { id: "086", text: "Region Østdanmark" }] },
        { id: "SKATPCT", values: [{ id: "KOM", text: "Kommuneskat" }] },
      ],
    };
    const described = describeTable(info, { id: "PSKAT", area: "OMRÅDE", series: "SKATPCT" }, parseRulesYear(source));
    expect(described.period).toBe("2026");
    expect(described.areas.map((a: { code: string }) => a.code)).toEqual(["000", "086"]);
  });
});
