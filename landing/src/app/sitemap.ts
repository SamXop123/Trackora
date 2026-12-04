import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: "https://trackora-tracker.vercel.app",
      lastModified: new Date("2026-12-03"),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];
}
