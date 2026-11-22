// Which kommune did a mistyped address mean? Used by the 404 page only, so a link like /kommune/københavn,
// /kommune/kobenhavn or /kommune/Aarhus-Kommune still gets the reader to the right page. Pure and data-free: the
// caller passes the list, so the 404 bundle carries names and slugs only.

export type KommuneRef = { name: string; slug: string };

const MAX_SUGGESTIONS = 3;

/**
 * Loose key: lower case, æ ø å and their spelled-out forms (ae, oe, aa) folded to one letter, other accents dropped,
 * no spaces or hyphens. "København", "koebenhavn" and "Kobenhavn" all become "kobenhavn".
 */
export function looseKey(text: string): string {
  return text
    .normalize("NFC")
    .toLowerCase()
    .replace(/æ/g, "a")
    .replace(/ø/g, "o")
    .replace(/å/g, "a")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "")
    .replace(/aa/g, "a")
    .replace(/ae/g, "a")
    .replace(/oe/g, "o");
}

/** The part of the path that names the kommune: last segment, decoded, without ".html" and a trailing "kommune". */
export function slugFromPath(pathname: string): string {
  const last = pathname.split("?")[0].split("#")[0].split("/").filter(Boolean).pop() ?? "";
  let text = last;
  try {
    text = decodeURIComponent(last);
  } catch {
    // A malformed escape is matched as typed.
  }
  return looseKey(text.replace(/\.html?$/i, "")).replace(/kommune$/, "");
}

function editDistance(a: string, b: string): number {
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = row;
  }
  return prev[b.length];
}

/**
 * Kommuner the path probably meant, at most three. Empty when nothing is close or too many fit: the 404 then stays
 * as it is. Order of tries: same loose key, then the typed text is the start of a name ("lyngby" for Lyngby-Taarbæk),
 * then one or two typos.
 */
export function suggestKommuner(pathname: string, kommuner: KommuneRef[]): KommuneRef[] {
  const key = slugFromPath(pathname);
  if (key.length < 3) return [];
  const keyed = kommuner.map((k) => ({ k, key: looseKey(k.name) }));

  const exact = keyed.filter((x) => x.key === key);
  if (exact.length) return exact.map((x) => x.k).slice(0, MAX_SUGGESTIONS);

  // Too short to tell apart ("fre" fits five kommuner): no guess rather than an arbitrary three.
  const prefix = keyed.filter((x) => x.key.startsWith(key));
  if (prefix.length) return prefix.length <= MAX_SUGGESTIONS ? prefix.map((x) => x.k) : [];

  if (key.length < 4) return [];
  const allowed = key.length >= 7 ? 2 : 1;
  const scored = keyed.map((x) => ({ k: x.k, d: editDistance(key, x.key) })).filter((x) => x.d <= allowed);
  if (!scored.length) return [];
  const best = Math.min(...scored.map((x) => x.d));
  const closest = scored.filter((x) => x.d === best).map((x) => x.k);
  return closest.length <= MAX_SUGGESTIONS ? closest : [];
}
