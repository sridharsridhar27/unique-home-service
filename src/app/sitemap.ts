import type { MetadataRoute } from "next";
import { SITEMAP_PAGES, absolute } from "@/lib/seo";

/** /sitemap.xml — every indexable page, most important first */
export default function sitemap(): MetadataRoute.Sitemap {
  return SITEMAP_PAGES.map(({ path, priority }) => ({
    url: absolute(path),
    changeFrequency: path === "/gallery" ? "weekly" : "monthly",
    priority,
  }));
}
