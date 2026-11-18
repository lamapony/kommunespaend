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
export const DISCLAIMER = "Uafhængigt værktøj, ikke en myndighed. Ikke rådgivning.";
