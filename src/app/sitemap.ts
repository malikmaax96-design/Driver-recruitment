import type { MetadataRoute } from "next";
import { LIVE_LOCATIONS } from "@/config/locations";
import { siteUrl } from "@/config/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl().origin;
  return [
    { url: `${base}/drive`, changeFrequency: "weekly", priority: 1 },
    ...LIVE_LOCATIONS.map((l) => ({
      url: `${base}/drive/${l.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
  ];
}
