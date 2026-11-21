// Only the two kommune codes live in the URL (?a=101&b=147). Pay, church membership, children and land value never do.
import { byCode, bySlug } from "./data";

export function readPair(search: string): { a: string | null; b: string | null } {
  const p = new URLSearchParams(search);
  // A kommune code as shared ("101"), zero-padded ("0101") or as the kommune page's slug ("koebenhavn").
  const ok = (v: string | null) => {
    if (!v) return null;
    if (byCode(v)) return v;
    if (/^\d{1,4}$/.test(v)) {
      const code = String(Number(v)).padStart(3, "0");
      if (byCode(code)) return code;
    }
    return bySlug(v.toLowerCase())?.code ?? null;
  };
  return { a: ok(p.get("a")), b: ok(p.get("b")) };
}

export function pairQuery(a: string | null, b: string | null): string {
  const p = new URLSearchParams();
  if (a) p.set("a", a);
  if (b) p.set("b", b);
  const s = p.toString();
  return s ? `?${s}` : "";
}
