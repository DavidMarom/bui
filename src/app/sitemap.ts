import type { MetadataRoute } from "next";
import { components } from "@/registry";
import { siteUrl } from "@/registry/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "/",
    "/components",
    ...components.map(({ slug }) => `/components/${slug}`),
  ].map((path) => ({ url: `${siteUrl}${path}` }));
}
