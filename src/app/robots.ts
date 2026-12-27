import type { MetadataRoute } from "next";

const BASE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://learnseek.vercel.app";

export default function robots(): MetadataRoute.Robots {
  return {
    // Search result pages and the API aren't useful in Google, so only the main pages are listed.
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/search", "/saved", "/list"] },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
