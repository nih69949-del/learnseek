import type { VideoResult } from "./types";

// Shown only when no search keys are set (local testing). Each sample card links
// to a real search for the topic on that platform, and is clearly marked as a sample.

export function demoResults(raw: string): VideoResult[] {
  const q = encodeURIComponent(raw);
  const query = raw.charAt(0).toUpperCase() + raw.slice(1);
  const base = {
    thumbnail: null,
    views: null,
    published: null,
    embedUrl: null,
    subscribers: null,
  };
  const rows: Omit<VideoResult, keyof typeof base | "id">[] = [
    { url: `https://www.youtube.com/results?search_query=${q}+animation`, title: `${query}, animated in 6 minutes`, platform: "youtube", creator: "Sample channel", durationSec: 372, snippet: null, relevance: 95, level: "beginner", style: "animation", examFocused: false, why: "Sample: quick animated overview" },
    { url: `https://www.tiktok.com/search?q=${q}`, title: `${query} in 60 seconds`, platform: "tiktok", creator: "@sampleteacher", durationSec: 58, snippet: null, relevance: 90, level: "beginner", style: "talking", examFocused: false, why: "Sample: one-minute recap" },
    { url: `https://www.youtube.com/results?search_query=${q}+ap+review`, title: `${query}: AP review with practice questions`, platform: "youtube", creator: "Sample tutor", durationSec: 1140, snippet: null, relevance: 88, level: "intermediate", style: "whiteboard", examFocused: true, why: "Sample: exam-style practice" },
    { url: `https://www.reddit.com/search/?q=${q}+video`, title: `Best video that finally made ${raw} click?`, platform: "reddit", creator: "r/sample", durationSec: null, snippet: null, relevance: 70, level: "intermediate", style: "other", examFocused: false, why: "Sample: students recommending videos" },
    { url: `https://www.youtube.com/results?search_query=${q}+lecture`, title: `Lecture: ${raw} in depth`, platform: "youtube", creator: "Sample university", durationSec: 3010, snippet: null, relevance: 82, level: "advanced", style: "lecture", examFocused: false, why: "Sample: full university lecture" },
    { url: `https://x.com/search?q=${q}%20filter%3Avideos`, title: `Thread: ${raw} explained with clips`, platform: "x", creator: "@samplescience", durationSec: 140, snippet: null, relevance: 64, level: "intermediate", style: "demo", examFocused: false, why: "Sample: short clips in a thread" },
    { url: `https://www.khanacademy.org/search?page_search_query=${q}`, title: `Intro to ${raw}`, platform: "khan", creator: "Khan Academy", durationSec: 600, snippet: null, relevance: 80, level: "beginner", style: "whiteboard", examFocused: false, why: "Sample: step-by-step lesson" },
    { url: `https://vimeo.com/search?q=${q}`, title: `${query}: a 3D tour`, platform: "vimeo", creator: "Sample studio", durationSec: 245, snippet: null, relevance: 74, level: "intermediate", style: "animation", examFocused: false, why: "Sample: detailed 3D animation" },
  ];
  return rows.map((r, i) => ({ ...base, ...r, id: `demo:${i}` }));
}
