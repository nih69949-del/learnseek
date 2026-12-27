import type { Platform } from "./types";

const DOMAIN: Record<Platform, string> = {
  youtube: "youtube.com",
  tiktok: "tiktok.com",
  reddit: "reddit.com",
  x: "x.com",
  instagram: "instagram.com",
  vimeo: "vimeo.com",
  khan: "khanacademy.org",
  ted: "ted.com",
  web: "",
};

/** The site's own small icon, as Google's favicon service serves it. */
export function faviconFor(platform: Platform, url?: string): string | null {
  let domain = DOMAIN[platform];
  if (!domain && url) {
    try {
      domain = new URL(url).hostname;
    } catch {}
  }
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=64` : null;
}
