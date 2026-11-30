import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site-url";

/** Thanks pages are kept out of search with a noindex meta tag (they must stay crawlable for that to work). */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl().origin}/sitemap.xml`,
  };
}
