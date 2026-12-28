import type { MetadataRoute } from "next";
import { SITE_URL, absolute } from "@/lib/seo";

/** /robots.txt — the whole public site may be crawled; points crawlers at the sitemap */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: absolute("/sitemap.xml"),
    host: SITE_URL,
  };
}
