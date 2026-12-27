// Filters for the Google search. Google can't filter by length or level, so each one adds
// a plain word to the search. Results lean toward the choice; only the site filter is exact.
// Plain words (not long OR lists) keep Google's own "Showing results for" line readable.

export type Where = "all" | "youtube" | "tiktok" | "reddit" | "x" | "instagram" | "vimeo" | "khan";
export type Boosts = { where: Where; type: string };
export const NO_BOOSTS: Boosts = { where: "all", type: "" };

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

export const TYPE_OPTIONS: { label: string; words: string }[] = [
  { label: "Quick", words: "quick" },
  { label: "Detailed", words: "full lesson" },
  { label: "Beginner", words: "for beginners" },
  { label: "Advanced", words: "advanced" },
  { label: "Animated", words: "animation" },
  { label: "Whiteboard", words: "whiteboard" },
  { label: "Lecture", words: "lecture" },
  { label: "Demo / lab", words: "experiment" },
  { label: "Exam prep", words: "exam review" },
];

export function buildQuery(q: string, b: Boosts): string {
  const site = WHERE_OPTIONS.find((o) => o.value === b.where)?.site;
  return [q.trim(), b.type, site ? `site:${site}` : ""].filter(Boolean).join(" ");
}

/** The same search on each site itself, for when Google's search box can't load. */
export function directLinks(q: string): { label: string; url: string }[] {
  const e = encodeURIComponent(q);
  return [
    { label: "YouTube", url: `https://www.youtube.com/results?search_query=${e}` },
    { label: "TikTok", url: `https://www.tiktok.com/search?q=${e}` },
    { label: "Reddit", url: `https://www.reddit.com/search/?q=${e}` },
    { label: "Khan Academy", url: `https://www.khanacademy.org/search?page_search_query=${e}` },
    { label: "Vimeo", url: `https://vimeo.com/search?q=${e}` },
  ];
}
