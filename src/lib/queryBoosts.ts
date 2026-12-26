// Filters for the Google search box. Google can't filter by video length or level
// directly, so each filter adds words or a site: limit to the search. Results
// lean toward what was picked instead of matching it exactly.

export type Where = "all" | "youtube" | "tiktok" | "reddit" | "x" | "instagram" | "vimeo" | "khan";
export type Length = "any" | "quick" | "detailed";
export type Level = "any" | "beginner" | "advanced";
export type Style = "any" | "animation" | "whiteboard" | "lecture" | "demo";

export type Boosts = { where: Where; length: Length; level: Level; style: Style; exam: boolean };
export const NO_BOOSTS: Boosts = { where: "all", length: "any", level: "any", style: "any", exam: false };

export const WHERE_OPTIONS: { value: Where; label: string; site?: string }[] = [
  { value: "all", label: "Everywhere" },
  { value: "youtube", label: "YouTube", site: "youtube.com" },
  { value: "tiktok", label: "TikTok", site: "tiktok.com" },
  { value: "reddit", label: "Reddit", site: "reddit.com" },
  { value: "x", label: "X", site: "x.com" },
  { value: "instagram", label: "Instagram", site: "instagram.com" },
  { value: "vimeo", label: "Vimeo", site: "vimeo.com" },
  { value: "khan", label: "Khan Academy", site: "khanacademy.org" },
];

export const LENGTH_OPTIONS: { value: Length; label: string; words?: string }[] = [
  { value: "quick", label: "Quick (under 5 min)", words: '(shorts OR "in 60 seconds" OR "in 1 minute" OR "in 2 minutes" OR "in 5 minutes" OR quick)' },
  { value: "detailed", label: "Detailed", words: '(lecture OR "full lesson" OR "in depth" OR "complete guide")' },
];

export const LEVEL_OPTIONS: { value: Level; label: string; words?: string }[] = [
  { value: "beginner", label: "Beginner", words: '(beginners OR basics OR intro OR "explained simply" OR easy)' },
  { value: "advanced", label: "Advanced", words: '(advanced OR "in depth" OR mechanism OR derivation OR university)' },
];

export const STYLE_OPTIONS: { value: Style; label: string; words?: string }[] = [
  { value: "animation", label: "Animated", words: "(animation OR animated)" },
  { value: "whiteboard", label: "Whiteboard", words: "(whiteboard OR drawing OR sketch)" },
  { value: "lecture", label: "Lecture", words: "(lecture OR class OR professor)" },
  { value: "demo", label: "Demo / lab", words: "(experiment OR lab OR demonstration)" },
];

export const EXAM_WORDS = '(review OR exam OR "practice problems" OR AP OR IB OR "test prep")';

export function buildQuery(q: string, b: Boosts): string {
  const parts = [q.trim()];
  const add = (w?: string) => w && parts.push(w);
  add(LENGTH_OPTIONS.find((o) => o.value === b.length)?.words);
  add(LEVEL_OPTIONS.find((o) => o.value === b.level)?.words);
  add(STYLE_OPTIONS.find((o) => o.value === b.style)?.words);
  if (b.exam) add(EXAM_WORDS);
  const site = WHERE_OPTIONS.find((o) => o.value === b.where)?.site;
  if (site) parts.push(`site:${site}`);
  return parts.join(" ");
}

export function boostCount(b: Boosts): number {
  return (b.where !== "all" ? 1 : 0) + (b.length !== "any" ? 1 : 0) + (b.level !== "any" ? 1 : 0) + (b.style !== "any" ? 1 : 0) + (b.exam ? 1 : 0);
}
