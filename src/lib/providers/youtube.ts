import "server-only";
import type { Candidate } from "../candidate";
import { embedUrlFor, parseIsoDuration } from "../platforms";

// YouTube Data API v3. Free quota is 10,000 units a day: one search costs 100,
// the details lookups cost 1 each, so about 95 fresh searches a day. Results are
// cached at the CDN, so repeat searches cost nothing.

// The base can be pointed at a local stand-in for testing.
const API = process.env.YOUTUBE_API_BASE || "https://www.googleapis.com/youtube/v3";

type SearchItem = {
  id: { videoId?: string };
  snippet: { title: string; channelId: string; channelTitle: string; publishedAt: string; description: string; thumbnails: Record<string, { url: string }> };
};
type VideoItem = {
  id: string;
  contentDetails?: { duration?: string };
  statistics?: { viewCount?: string };
};
type ChannelItem = { id: string; statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean } };

export async function searchYouTube(term: string, key: string, max = 20): Promise<Candidate[]> {
  const params = new URLSearchParams({
    part: "snippet",
    q: term,
    type: "video",
    maxResults: String(max),
    safeSearch: "strict",
    relevanceLanguage: "en",
    key,
  });
  const res = await fetch(`${API}/search?${params}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`YouTube search ${res.status}`);
  const data = (await res.json()) as { items?: SearchItem[] };
  const items = (data.items ?? []).filter((i) => i.id.videoId);
  if (items.length === 0) return [];

  const ids = items.map((i) => i.id.videoId!).join(",");
  const channelIds = [...new Set(items.map((i) => i.snippet.channelId))].join(",");
  const [videos, channels] = await Promise.all([
    fetch(`${API}/videos?${new URLSearchParams({ part: "contentDetails,statistics", id: ids, key })}`, { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: VideoItem[] }) => d.items ?? [])
      .catch(() => [] as VideoItem[]),
    fetch(`${API}/channels?${new URLSearchParams({ part: "statistics", id: channelIds, key })}`, { signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((d: { items?: ChannelItem[] }) => d.items ?? [])
      .catch(() => [] as ChannelItem[]),
  ]);
  const videoById = new Map(videos.map((v) => [v.id, v]));
  const subsByChannel = new Map(
    channels.map((c) => [c.id, c.statistics?.hiddenSubscriberCount ? null : Number(c.statistics?.subscriberCount ?? NaN)]),
  );

  return items.map((item) => {
    const id = item.id.videoId!;
    const v = videoById.get(id);
    const url = `https://www.youtube.com/watch?v=${id}`;
    const thumbs = item.snippet.thumbnails;
    const subs = subsByChannel.get(item.snippet.channelId);
    const views = Number(v?.statistics?.viewCount ?? NaN);
    return {
      id: `yt:${id}`,
      url,
      title: decodeEntities(item.snippet.title),
      platform: "youtube" as const,
      creator: decodeEntities(item.snippet.channelTitle),
      thumbnail: (thumbs.high ?? thumbs.medium ?? thumbs.default)?.url ?? `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      durationSec: parseIsoDuration(v?.contentDetails?.duration),
      views: Number.isFinite(views) ? views : null,
      published: item.snippet.publishedAt,
      snippet: decodeEntities(item.snippet.description).slice(0, 300) || null,
      embedUrl: embedUrlFor(url),
      subscribers: subs != null && Number.isFinite(subs) ? subs : null,
    };
  });
}

function decodeEntities(s: string): string {
  return s
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
