// Only the two kommune codes live in the URL (?a=101&b=147). Pay, church membership, children and land value never do.
import { byCode } from "./data";

/** The pair the static HTML is built with (København and Frederiksberg). */
export const DEFAULT_PAIR = { a: "101", b: "147" } as const;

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

/** Id of the style that hides the comparator until it shows the pair from the URL. */
export const PAIR_PENDING_ID = "pair-pending";
/** Marks the comparator root (`data-comparator` in Comparator.tsx), so the pending style can hide it. */
export const COMPARATOR_ATTR = "data-comparator";
/** After this, the comparator is shown even if the app script never ran, so a failed load never leaves it blank. */
export const PAIR_PENDING_MAX_MS = 5000;

/**
 * Inline script for the static HTML, placed before the comparator. The HTML is built with DEFAULT_PAIR, so a link
 * with another ?a=&b= (a shared link, the form on a kommune page) would show København and Frederiksberg with their
 * figures until the app has read the URL (over a second on a slow phone). When the URL names another pair, this
 * hides the comparator (space kept, so nothing moves) until Comparator has put that pair on screen and removes it.
 */
export function pairPendingScript(): string {
  const css = `[${COMPARATOR_ATTR}]{visibility:hidden}`;
  return (
    `(function(){try{var p=new URLSearchParams(location.search),a=p.get("a"),b=p.get("b");` +
    `if((a&&a!==${JSON.stringify(DEFAULT_PAIR.a)})||(b&&b!==${JSON.stringify(DEFAULT_PAIR.b)})){` +
    `var s=document.createElement("style");s.id=${JSON.stringify(PAIR_PENDING_ID)};s.textContent=${JSON.stringify(css)};` +
    `document.head.appendChild(s);setTimeout(function(){s.remove()},${PAIR_PENDING_MAX_MS})}}catch(e){}})()`
  );
}
