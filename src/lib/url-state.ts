// Only the two kommune codes live in the URL (?a=101&b=147). Pay, church membership, children and land value never do.
import { byCode } from "./data";

export function readPair(search: string): { a: string | null; b: string | null } {
  const p = new URLSearchParams(search);
  const ok = (v: string | null) => (v && byCode(v) ? v : null);
  return { a: ok(p.get("a")), b: ok(p.get("b")) };
}

export function pairQuery(a: string | null, b: string | null): string {
  const p = new URLSearchParams();
  if (a) p.set("a", a);
  if (b) p.set("b", b);
  const s = p.toString();
  return s ? `?${s}` : "";
}
