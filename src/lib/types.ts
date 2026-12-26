export type Platform =
  | "youtube"
  | "tiktok"
  | "reddit"
  | "x"
  | "instagram"
  | "vimeo"
  | "khan"
  | "web";

export type Level = "beginner" | "intermediate" | "advanced";
export type Style = "animation" | "whiteboard" | "lecture" | "demo" | "talking" | "other";

export type VideoResult = {
  id: string; // stable key, e.g. "yt:dQw4w9WgXcQ"
  url: string;
  title: string;
  platform: Platform;
  creator: string | null;
  thumbnail: string | null;
  durationSec: number | null;
  views: number | null;
  published: string | null; // free text like "2 years ago" or an ISO date
  snippet: string | null;
  embedUrl: string | null;
  subscribers: number | null; // YouTube only
  // Filled in by ranking
  relevance: number; // 0-100
  level: Level;
  style: Style;
  examFocused: boolean;
  why: string | null; // one short line on why it fits
};

export type SearchResponse = {
  query: string;
  correctedQuery: string | null;
  topic: string;
  results: VideoResult[];
  sources: Platform[];
  mode: "live" | "demo";
  aiRanked: boolean;
};

export const LIMITS = {
  queryLength: 150,
};
