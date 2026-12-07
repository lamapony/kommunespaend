// Only the two kommune codes live in the URL (?a=101&b=147). Pay, church membership, children and land value never do.
import { byCode } from "./data";

export type Side = "a" | "b";

export function readPair(search: string): { a: string | null; b: string | null } {
  const p = new URLSearchParams(search);
  const ok = (v: string | null) => (v && byCode(v) ? v : null);
  return { a: ok(p.get("a")), b: ok(p.get("b")) };
}

/**
 * Sides whose code in the URL names none of the 98 kommuner (a link cut short in a chat, a typo). The comparator keeps
 * its own kommune there and says so, instead of silently showing another kommune than the link asks for. An absent or
 * empty parameter is not unknown: the link simply does not name that side.
 */
export function unknownSides(search: string): Side[] {
  const p = new URLSearchParams(search);
  return (["a", "b"] as const).filter((s) => {
    const v = p.get(s);
    return v !== null && v.trim() !== "" && !byCode(v);
  });
}

export function pairQuery(a: string | null, b: string | null): string {
  const p = new URLSearchParams();
  if (a) p.set("a", a);
  if (b) p.set("b", b);
  const s = p.toString();
  return s ? `?${s}` : "";
}
