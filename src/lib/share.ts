import { detectPlatform } from "./platforms";
import type { VideoResult } from "./types";
import { videoFromLink } from "./video";

// A shared list lives entirely in the link (after the #), so nothing is stored on a server.
// Anyone can write such a link, so everything read back is checked: only https links to
// the sites LearnSeek knows are kept.

export const MAX_SHARED = 25;
export type SharedList = { name: string; videos: VideoResult[] };

export function encodeList(name: string, videos: Pick<VideoResult, "url" | "title">[]): string {
  const data = { n: name.slice(0, 80), v: videos.slice(0, MAX_SHARED).map((v) => [v.url, v.title.slice(0, 100)]) };
  let bin = "";
  for (const b of new TextEncoder().encode(JSON.stringify(data))) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeList(code: string): SharedList | null {
  if (!code || code.length > 20000) return null;
  try {
    const bin = atob(code.replace(/-/g, "+").replace(/_/g, "/"));
    const data = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))) as { n?: unknown; v?: unknown };
    if (!Array.isArray(data.v)) return null;
    const videos: VideoResult[] = [];
    const seen = new Set<string>();
    for (const item of data.v.slice(0, MAX_SHARED)) {
      if (!Array.isArray(item) || typeof item[0] !== "string" || typeof item[1] !== "string") continue;
      if (!/^https:\/\//i.test(item[0]) || detectPlatform(item[0]) === "web") continue;
      const v = videoFromLink(item[0], item[1].slice(0, 100) || "Untitled video");
      if (!seen.has(v.id)) videos.push(v);
      seen.add(v.id);
    }
    if (videos.length === 0) return null;
    return { name: typeof data.n === "string" && data.n.trim() ? data.n.trim().slice(0, 80) : "Shared videos", videos };
  } catch {
    return null;
  }
}
