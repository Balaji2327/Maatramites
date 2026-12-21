import type { MetadataRoute } from "next";

const SITE_URL = "https://www.maatramites.tech";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/login", "/llms.txt", "/llms-full.txt"],
        disallow: ["/admin/", "/student/", "/alumni/", "/forgot-password"],
      },
      {
        userAgent: ["GPTBot", "ChatGPT-User", "ClaudeBot", "PerplexityBot", "Google-Extended"],
        allow: ["/", "/login", "/llms.txt", "/llms-full.txt"],
        disallow: ["/admin/", "/student/", "/alumni/", "/forgot-password"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
