import { HOME_TITLE, SITE_NAME } from "./site";

/**
 * Browser tab title for a compared pair: "Odense eller Aarhus: forskel om året | Kommunespænd". Only kommune names,
 * never anything the reader typed. The same kommune twice is no pair: the home title then.
 */
export function pairTitle(a: { code: string; name: string }, b: { code: string; name: string }): string {
  if (a.code === b.code) return `${HOME_TITLE} | ${SITE_NAME}`;
  return `${a.name} eller ${b.name}: forskel om året | ${SITE_NAME}`;
}
