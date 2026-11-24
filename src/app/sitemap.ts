import type { MetadataRoute } from "next";
import { KOMMUNER, SOURCES } from "@/lib/data";
import { CONSTANTS, L35, MINISTRY_SAVINGS } from "@/lib/constants";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

/** Latest of a list of ISO dates (YYYY-MM-DD or full timestamps), as YYYY-MM-DD. */
const latest = (dates: string[]) => dates.map((d) => d.slice(0, 10)).sort().at(-1)!;

// lastModified is when the content last changed at its source: the newest Statistikbanken table update for the data
// pages, plus the newest verified constant or 2027 check (shown on both) for the comparator and the method page.
// Never the build time.
const dataUpdated = latest(Object.values(SOURCES).map((s) => s.updated));
const rulesChecked = latest([dataUpdated, L35.checkedOn, MINISTRY_SAVINGS.checkedOn, ...CONSTANTS.map((c) => c.verifiedOn)]);

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, lastModified: rulesChecked, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/metode`, lastModified: rulesChecked, changeFrequency: "monthly", priority: 0.5 },
    ...KOMMUNER.map((k) => ({ url: `${SITE_URL}/kommune/${k.slug}`, lastModified: dataUpdated, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
