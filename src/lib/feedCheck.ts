import { FEED_VIDEOS, type FeedVideo } from "./feedVideos";

const words = (s: string) => new Set(s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !["the", "and", "how", "what", "for", "your"].includes(w)));

/** Asks YouTube for the real title and channel. Null means it's gone, blocked from other sites, or not the video we meant. */
async function check(v: FeedVideo): Promise<FeedVideo | null> {
  try {
    const url = `https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${v.id}`)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000), next: { revalidate: 86400 } });
    if ([400, 401, 403, 404].includes(res.status)) return drop(v, `status ${res.status}`);
    if (!res.ok) return v; // YouTube is busy: keep what we have
    const d = (await res.json()) as { title?: string; author_name?: string };
    if (!d.title || !d.author_name) return v;
    const real = words(`${d.title} ${d.author_name}`);
    if (![...words(v.title)].some((w) => real.has(w))) return drop(v, `is "${d.title}" by ${d.author_name}`);
    return { ...v, title: d.title.replace(/^DON.T SUBSCRIBE\s*\|\s*/i, "").slice(0, 160), creator: d.author_name.slice(0, 80) };
  } catch {
    return v;
  }
}

function drop(v: FeedVideo, why: string) {
  console.log(`[feed] dropped ${v.id} (${v.title}): ${why}`);
  return null;
}

export async function checkedVideos(): Promise<FeedVideo[]> {
  const out: FeedVideo[] = [];
  for (let i = 0; i < FEED_VIDEOS.length; i += 12) {
    for (const v of await Promise.all(FEED_VIDEOS.slice(i, i + 12).map(check))) if (v) out.push(v);
  }
  console.log(`[feed] ${out.length} of ${FEED_VIDEOS.length} videos ready`);
  return out;
}
