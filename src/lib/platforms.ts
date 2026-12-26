import type { Platform } from "./types";

export const PLATFORM_LABEL: Record<Platform, string> = {
  youtube: "YouTube",
  tiktok: "TikTok",
  reddit: "Reddit",
  x: "X",
  instagram: "Instagram",
  vimeo: "Vimeo",
  khan: "Khan Academy",
  web: "Web",
};

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\.|^m\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function detectPlatform(url: string): Platform {
  const h = hostOf(url);
  if (h === "youtube.com" || h === "youtu.be" || h.endsWith(".youtube.com")) return "youtube";
  if (h.endsWith("tiktok.com")) return "tiktok";
  if (h.endsWith("reddit.com") || h === "redd.it") return "reddit";
  if (h === "x.com" || h === "twitter.com") return "x";
  if (h.endsWith("instagram.com")) return "instagram";
  if (h.endsWith("vimeo.com")) return "vimeo";
  if (h.endsWith("khanacademy.org")) return "khan";
  return "web";
}

export function youtubeId(url: string): string | null {
  try {
    const u = new URL(url);
    const h = u.hostname.replace(/^www\.|^m\./, "");
    if (h === "youtu.be") return clean(u.pathname.slice(1));
    if (h.endsWith("youtube.com")) {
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
  const m = url.match(/tiktok\.com\/@[^/]+\/video\/(\d{8,25})/);
  return m ? m[1] : null;
}

function vimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d{5,12})(?:$|[/?#])/);
  return m ? m[1] : null;
}

function instagramId(url: string): string | null {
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
    return `${hostOf(url)}${u.pathname.replace(/\/$/, "")}`.toLowerCase();
  } catch {
    return url;
  }
}

/** "1:02:03" or "10:32" -> seconds */
export function parseClock(text: string | null | undefined): number | null {
  if (!text) return null;
  const parts = text.trim().split(":").map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return parts.reduce((acc, n) => acc * 60 + n, 0);
}

/** YouTube's "PT1H2M3S" -> seconds */
export function parseIsoDuration(text: string | null | undefined): number | null {
  if (!text) return null;
  const m = text.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/);
  if (!m) return null;
  const [, d, h, min, s] = m.map((x) => (x ? Number(x) : 0));
  return d * 86400 + h * 3600 + min * 60 + s;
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
