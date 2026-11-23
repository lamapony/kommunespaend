// Kommune page headings use the kommune's own name, not DST's short name plus " Kommune".
import { describe, expect, it } from "vitest";
import { KOMMUNER, officialName } from "@/lib/data";

describe("officialName", () => {
  it("København and Bornholm use their own names (kk.dk, brk.dk)", () => {
    expect(officialName({ code: "101", name: "København" })).toBe("Københavns Kommune");
    expect(officialName({ code: "400", name: "Bornholm" })).toBe("Bornholms Regionskommune");
  });

  it("every other kommune is DST's name plus ' Kommune', genitive names kept as DST writes them", () => {
    const others = KOMMUNER.filter((k) => k.code !== "101" && k.code !== "400");
    expect(others).toHaveLength(96);
    for (const k of others) expect(officialName(k)).toBe(`${k.name} Kommune`);
    expect(officialName(KOMMUNER.find((k) => k.code === "480")!)).toBe("Nordfyns Kommune");
    expect(officialName(KOMMUNER.find((k) => k.code === "751")!)).toBe("Aarhus Kommune");
  });

  it("no heading reads 'København Kommune' or 'Bornholm Kommune'", () => {
    const all = KOMMUNER.map(officialName);
    expect(all).not.toContain("København Kommune");
    expect(all).not.toContain("Bornholm Kommune");
    expect(new Set(all).size).toBe(98);
  });
});
