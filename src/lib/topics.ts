// Turns pasted notes, a study guide or a syllabus into a list of topics to search.
// Plain rules that run in the browser, so notes never leave the device.

export const MAX_TOPICS = 30;
export const ADMIN = /\b(homework|hw|due|quiz(zes)?|office hours?|grading|grade[sd]?|attendance|late work|syllabus|textbook|email|phone|materials?|supplies|objectives?|page|pp?\.|no class|holiday|name|date|period|teacher|professor|test on|study guide|review sheet)\b/i;
const MONTH = /^(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d{0,2}(st|nd|rd|th)?\s*[:,-]?\s*/i;

export function extractTopics(notes: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of notes.slice(0, 20000).split(/\r?\n|;|•/)) {
    let line = raw
      .replace(/^[\s>*#\-–—•◦▪·]+/, "")
      .replace(/^\(?(\d{1,3}(\.\d+)*|[a-z]|[ivx]{1,4})[.)]\s+/i, "")
      .replace(/^(unit|chapter|ch|lesson|section|topic|week|day|module|part)\s*\.?\s*\d+(\.\d+)*\s*(\([^)]*\))?\s*[:.\-–—]?\s*/i, "")
      .replace(MONTH, "")
      .replace(/\*\*|__|`/g, "")
      .trim();
    if (!line) continue;
    const isQuestion = line.endsWith("?");
    if (!isQuestion) {
      // "Osmosis: movement of water..." and "Osmosis is the movement..." are both about osmosis.
      const def = line.match(/^(.{2,60}?)(?:\s*[:=→]\s+|\s+[-–—]\s+|\s+(?:is|are|means|refers to|was|were)\s+)(.+)$/i);
      if (def && !/^(this|that|it|they|these|there|he|she|we|you|what|which|who)$/i.test(def[1].trim())) line = def[1];
    }
    line = line.replace(/[\s.,:;]+$/, "").replace(/\s+/g, " ").trim();
    const words = line.split(" ").length;
    if (line.length < 3 || /^[\d\W]+$/.test(line)) continue;
    if (words > (isQuestion ? 16 : 9)) continue;
    if (!isQuestion && ADMIN.test(line)) continue;
    const key = line.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(line);
    if (out.length >= MAX_TOPICS) break;
  }
  return out;
}
