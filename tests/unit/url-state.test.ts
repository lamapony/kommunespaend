import { describe, expect, it } from "vitest";
import { readPair, unknownSides } from "@/lib/url-state";

describe("unknownSides", () => {
  it("is empty for a link with two known kommune codes", () => {
    expect(unknownSides("?a=751&b=461")).toEqual([]);
  });

  it("is empty when a side is absent or empty: the link does not name it", () => {
    expect(unknownSides("")).toEqual([]);
    expect(unknownSides("?a=751")).toEqual([]);
    expect(unknownSides("?a=&b=%20")).toEqual([]);
  });

  it("names each side whose code is no kommune, and readPair never re-reads it as one", () => {
    expect(unknownSides("?a=75&b=461")).toEqual(["a"]);
    expect(unknownSides("?a=751&b=999")).toEqual(["b"]);
    expect(unknownSides("?a=koebenhavn&b=000")).toEqual(["a", "b"]);
    expect(readPair("?a=75&b=461")).toEqual({ a: null, b: "461" });
  });
});
