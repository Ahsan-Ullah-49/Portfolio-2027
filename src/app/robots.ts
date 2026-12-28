import type { MetadataRoute } from "next";
import { site } from "@/data/site";

export const dynamic = "force-static";
/** Everybody may read the site. The AI assistants are named, so the permission is clear. */
export default function robots(): MetadataRoute.Robots {
  const ai = [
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
    "CCBot",
  ];
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      { userAgent: ai, allow: "/" },
    ],
    sitemap: `${site.url}/sitemap.xml`,
  };
}
