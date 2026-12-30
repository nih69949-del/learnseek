import type { MetadataRoute } from "next";

const BASE = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://learnseek.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    { url: `${BASE}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${BASE}/foryou`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${BASE}/study`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/study/guide`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${BASE}/how-to-use`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${BASE}/suggest`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${BASE}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
