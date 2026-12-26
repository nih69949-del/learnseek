import "server-only";
import type { Candidate } from "../candidate";
import { canonicalKey, detectPlatform, embedUrlFor, parseClock, youtubeId } from "../platforms";

// Serper.dev returns Google results as JSON. Google's video tab already covers
// TikTok, X, Instagram, Vimeo, Khan Academy and more; a site: search adds Reddit
// threads and extra TikToks that the video tab misses. Each call is one credit.

const BASE = process.env.SERPER_API_BASE || "https://google.serper.dev"; // can point at a local stand-in for testing

type VideoHit = { title: string; link: string; snippet?: string; imageUrl?: string; duration?: string; source?: string; channel?: string; date?: string };
type OrganicHit = { title: string; link: string; snippet?: string; date?: string; imageUrl?: string };

async function call<T>(path: string, body: Record<string, unknown>, key: string): Promise<T> {
  const res = await fetch(`${BASE}/${path}`, {
    method: "POST",
    headers: { "X-API-KEY": key, "Content-Type": "application/json" },
    body: JSON.stringify({ gl: "us", hl: "en", safe: "active", ...body }),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Serper ${path} ${res.status}`);
  return (await res.json()) as T;
}

export async function searchVideoTab(term: string, key: string): Promise<Candidate[]> {
  const data = await call<{ videos?: VideoHit[] }>("videos", { q: term, num: 20 }, key);
  return (data.videos ?? []).map((v) => fromHit(v.link, v.title, v.snippet, v.imageUrl, parseClock(v.duration), v.channel ?? null, v.date ?? null));
}

/** Searches inside one site, e.g. "site:tiktok.com" or "site:reddit.com". */
export async function searchSite(term: string, site: string, key: string): Promise<Candidate[]> {
  const data = await call<{ organic?: OrganicHit[] }>("search", { q: `${term} site:${site}`, num: 10 }, key);
  return (data.organic ?? []).map((o) => fromHit(o.link, o.title, o.snippet, o.imageUrl, null, null, o.date ?? null));
}

function fromHit(
  link: string,
  title: string,
  snippet: string | undefined,
  image: string | undefined,
  durationSec: number | null,
  channel: string | null,
  date: string | null,
): Candidate {
  const platform = detectPlatform(link);
  const yt = youtubeId(link);
  return {
    id: canonicalKey(link),
    url: link,
    title: cleanTitle(title, platform),
    platform,
    creator: channel ?? creatorFromUrl(link),
    thumbnail: yt ? `https://i.ytimg.com/vi/${yt}/hqdefault.jpg` : image ?? null,
    durationSec,
    views: null,
    published: date,
    snippet: snippet ?? null,
    embedUrl: embedUrlFor(link),
    subscribers: null,
  };
}

function cleanTitle(title: string, platform: Candidate["platform"]): string {
  let t = title.replace(/\s+/g, " ").trim();
  if (platform === "tiktok") t = t.replace(/\s*\|\s*TikTok$/i, "");
  if (platform === "reddit") t = t.replace(/\s*:\s*r\/\w+$/i, "").replace(/\s*-\s*Reddit$/i, "");
  if (platform === "youtube") t = t.replace(/\s*-\s*YouTube$/i, "");
  if (platform === "khan") t = t.replace(/\s*\|\s*Khan Academy$/i, "");
  return t;
}

function creatorFromUrl(link: string): string | null {
  const tt = link.match(/tiktok\.com\/@([^/?#]+)/);
  if (tt) return `@${tt[1]}`;
  const rd = link.match(/reddit\.com\/r\/([^/?#]+)/);
  if (rd) return `r/${rd[1]}`;
  const x = link.match(/(?:x|twitter)\.com\/([^/?#]+)\/status/);
  if (x) return `@${x[1]}`;
  try {
    return new URL(link).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
