import type { MetadataRoute } from "next";
import { siteUrl } from "@/registry/site";

/** Everything is open, to search engines and to AI crawlers. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
