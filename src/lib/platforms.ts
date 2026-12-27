import type { Platform } from "./types";

export const PLATFORM_LABEL: Record<Platform, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  reddit: "Reddit",
  x: "X",
  instagram: "Instagram",
  vimeo: "Vimeo",
  khan: "Khan Academy",
  ted: "TED",
  web: "Web",
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\.|^m\./, "").toLowerCase();
  } catch {
    return "";
  }
}

/** True for the site itself or its subdomains, but not lookalikes such as "eviltiktok.com". */
function isSite(host: string, site: string): boolean {
  return host === site || host.endsWith(`.${site}`);
}

export function detectPlatform(url: string): Platform {
  const h = hostOf(url);
  if (isSite(h, "youtube.com") || h === "youtu.be") return "youtube";
  if (isSite(h, "tiktok.com")) return "tiktok";
  if (isSite(h, "reddit.com") || h === "redd.it") return "reddit";
  if (isSite(h, "x.com") || isSite(h, "twitter.com")) return "x";
  if (isSite(h, "instagram.com")) return "instagram";
  if (isSite(h, "vimeo.com")) return "vimeo";
  if (isSite(h, "khanacademy.org")) return "khan";
  if (isSite(h, "ted.com")) return "ted";
  return "web";
}

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\.|^m\./, "");
    if (h === "youtu.be") return clean(u.pathname.slice(1));
    if (isSite(h, "youtube.com")) {
      if (u.pathname === "/watch") return clean(u.searchParams.get("v"));
      const m = u.pathname.match(/^\/(?:shorts|embed|live|v)\/([^/?#]+)/);
      if (m) return clean(m[1]);
    }
  } catch {}
  return null;
  function clean(id: string | null) {
    return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }
}

export function tiktokId(url: string): string | null {
  if (detectPlatform(url) !== "tiktok") return null;
  const m = url.match(/tiktok\.com\/@[^/]+\/video\/(\d{8,25})/);
  return m ? m[1] : null;
}

function vimeoId(url: string): string | null {
  if (detectPlatform(url) !== "vimeo") return null;
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d{5,12})(?:$|[/?#])/);
  return m ? m[1] : null;
}

function instagramId(url: string): string | null {
  if (detectPlatform(url) !== "instagram") return null;
  const m = url.match(/instagram\.com\/(?:reel|p)\/([A-Za-z0-9_-]{5,20})/);
  return m ? m[1] : null;
}

/** A URL we can show inside our own page, or null if the video should open on its site. */
export function embedUrlFor(url: string): string | null {
  const yt = youtubeId(url);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0`;
  const tt = tiktokId(url);
  if (tt) return `https://www.tiktok.com/embed/v2/${tt}`;
  const vm = vimeoId(url);
  if (vm) return `https://player.vimeo.com/video/${vm}?autoplay=1`;
  const ig = instagramId(url);
  if (ig) return `https://www.instagram.com/reel/${ig}/embed`;
  return null;
}

/** Same video found by two sources should merge into one card. */
export function canonicalKey(url: string): string {
  const yt = youtubeId(url);
  if (yt) return `yt:${yt}`;
  const tt = tiktokId(url);
  if (tt) return `tt:${tt}`;
  try {
    const u = new URL(url);
    return `${hostOf(url)}${u.pathname.replace(/\/$/, "")}`;
  } catch {
    return url;
  }
}

export function formatDuration(sec: number | null): string | null {
  if (sec == null) return null;
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function formatCount(n: number | null): string | null {
  if (n == null) return null;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n >= 10_000 ? 0 : 1)}K`;
  return String(n);
}
