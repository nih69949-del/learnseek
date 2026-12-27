export type Platform = "youtube" | "tiktok" | "reddit" | "x" | "instagram" | "vimeo" | "khan" | "ted" | "web";
export type Level = "beginner" | "intermediate" | "advanced";
export type Style = "animation" | "whiteboard" | "lecture" | "demo" | "other";

export type VideoResult = {
  id: string; // stable key, e.g. "yt:dQw4w9WgXcQ"
  url: string;
  title: string;
  platform: Platform;
  creator: string | null;
  thumbnail: string | null;
  durationSec: number | null;
  views: number | null;
  subscribers: number | null;
  snippet: string | null;
  embedUrl: string | null;
  // Only known for library videos
  level: Level | null;
  style: Style | null;
  exam: boolean;
};

export const LIMITS = { queryLength: 150 };
