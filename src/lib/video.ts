import { canonicalKey, detectPlatform, embedUrlFor, youtubeId } from "./platforms";
import type { VideoResult } from "./types";

/** Builds a video from just a link and a title. Everything risky (embed, thumbnail) comes from the checked link. */
export function videoFromLink(url: string, title: string, extra: Partial<VideoResult> = {}): VideoResult {
  const yt = youtubeId(url);
  return {
    id: canonicalKey(url), url, title, platform: detectPlatform(url),
    creator: null, thumbnail: yt ? `https://i.ytimg.com/vi/${yt}/mqdefault.jpg` : null,
    durationSec: null, views: null, subscribers: null, snippet: null,
    embedUrl: embedUrlFor(url), level: null, style: null, exam: false, ...extra,
  };
}
