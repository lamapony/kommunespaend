import type { MetadataRoute } from "next";
import { KOMMUNER } from "@/lib/data";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE_URL}/kommuner`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/metode`, changeFrequency: "monthly", priority: 0.5 },
    ...KOMMUNER.map((k) => ({ url: `${SITE_URL}/kommune/${k.slug}`, changeFrequency: "monthly" as const, priority: 0.7 })),
  ];
}
