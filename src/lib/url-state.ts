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

/**
 * Inline script for the home page, run while the HTML is parsed, before the comparator is painted: when the address
 * holds a pair, mark <html data-pair="pending">. CSS then hides the comparator (built with the default pair) until
 * the Comparator has applied the pair from the link and removes the mark. No-JS readers never get the mark.
 */
export const PAIR_PENDING_SCRIPT = `/[?&][ab]=/.test(location.search)&&document.documentElement.setAttribute("data-pair","pending")`;
