// Canonical origin. Set NEXT_PUBLIC_SITE_URL to the real domain at build time; until then the site is noindex.
const DEFAULT_SITE_URL = "https://kommunespaend.pages.dev";

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");

/** Index only when a real domain is configured (not the pages.dev default, not localhost). */
export const INDEXABLE = (() => {
  if (!process.env.NEXT_PUBLIC_SITE_URL) return false;
  try {
    const host = new URL(SITE_URL).hostname;
    return !host.endsWith(".pages.dev") && host !== "localhost" && host !== "127.0.0.1";
  } catch {
    return false;
  }
})();

export const SITE_NAME = "Kommunespænd";
/** Home page heading for search results; also the tab title whenever no pair of two kommuner is named. */
export const HOME_TITLE = "Kommuneskat, daginstitution pris og grundskyld: sammenlign to kommuner";
export const DISCLAIMER = "Uafhængigt værktøj, ikke en myndighed. Ikke rådgivning.";

/** Full Open Graph block per page (Next.js replaces, not merges, a parent's openGraph). */
export function openGraph(title: string, description: string, url: string) {
  return {
    type: "website" as const,
    locale: "da_DK",
    siteName: SITE_NAME,
    title,
    description,
    url,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Kommunespænd: sammenlign to kommuner" }],
  };
}
