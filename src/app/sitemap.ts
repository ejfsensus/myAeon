import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo/site";

const LAST_MODIFIED = new Date("2026-12-23T00:00:00.000Z");

/* All public, indexable routes. API routes are excluded. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: SITE_URL, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/app`, lastModified: LAST_MODIFIED, changeFrequency: "daily", priority: 0.9 },
    { url: `${SITE_URL}/zeus`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.85 },
    { url: `${SITE_URL}/birth-chart`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/transits`, lastModified: LAST_MODIFIED, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/privacy`, lastModified: LAST_MODIFIED, changeFrequency: "yearly", priority: 0.3 },
  ];
}
