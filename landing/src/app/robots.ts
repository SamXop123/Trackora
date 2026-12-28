import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = "https://trackora-tracker.vercel.app";

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/windows",
          "/linux",
          "/privacy",
          "/compare",
          "/compare/",
          "/faq",
          "/changelog",
          "/llms.txt",
          "/llms-full.txt",
        ],
        disallow: ["/api/"],
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "DuckDuckBot",
          "Applebot",
          "OAI-SearchBot",
          "GPTBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
          "Claude-SearchBot",
          "Google-Extended",
          "Applebot-Extended",
          "cohere-ai",
        ],
        allow: [
          "/",
          "/windows",
          "/linux",
          "/privacy",
          "/compare",
          "/compare/",
          "/faq",
          "/changelog",
          "/llms.txt",
          "/llms-full.txt",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
