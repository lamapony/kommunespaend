import type { MetadataRoute } from "next";
import { KOMMUNER, SOURCES, latestUpdate } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

// lastmod is the newest DST update among the tables, so a crawler re-reads the pages when the figures change
// (a new RES88 or PSKAT year) and not on every build.
const lastModified = latestUpdate(SOURCES);

export default function sitemap(): MetadataRoute.Sitemap {
  const entry = (path: string, priority: number) => ({
    url: `${SITE_URL}${path}`,
    ...(lastModified ? { lastModified } : {}),
    changeFrequency: "monthly" as const,
    priority,
  });
  return [entry("/", 1), entry("/metode", 0.5), ...KOMMUNER.map((k) => entry(`/kommune/${k.slug}`, 0.7))];
}
