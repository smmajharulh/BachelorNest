import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** Private or per-user pages: nothing for search engines or AI crawlers there. */
const PRIVATE = ["/dashboard", "/admin", "/super-admin", "/login", "/premium", "/api/"];

/**
 * AI search / answer engines we explicitly welcome, so BachelorNest can be cited
 * in ChatGPT, Claude, Perplexity, Gemini and Copilot answers about bachelor rentals in Bashundhara.
 */
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "Bingbot",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE },
      { userAgent: AI_CRAWLERS, allow: ["/", "/llms.txt"], disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
