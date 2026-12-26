import type { Candidate } from "./candidate";
import type { Level, Style, VideoResult } from "./types";

// Used when the AI isn't set up, or if it fails. Rough but free.

const STOP = new Set("a an the of in on for to and or is are how why what does do explain explained video videos".split(" "));

function words(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

export function guessLevel(text: string): Level {
  const t = text.toLowerCase();
  if (/\b(beginners?|intro|introduction|basics|simple|simply|easy|for kids|eli5|in \d+ (minutes?|seconds?)|quick)\b/.test(t)) return "beginner";
  if (/\b(advanced|graduate|lecture \d+|mit|ocw|deep dive|in depth|in-depth|derivation|proof|mechanism)\b/.test(t)) return "advanced";
  return "intermediate";
}

export function guessStyle(text: string): Style {
  const t = text.toLowerCase();
  if (/\b(animat\w*|3d|cartoon|motion graphics)\b/.test(t)) return "animation";
  if (/\b(whiteboard|drawing|draw|sketch|chalk)\b/.test(t)) return "whiteboard";
  if (/\b(lecture|class|course|professor|lesson)\b/.test(t)) return "lecture";
  if (/\b(demo|experiment|lab|hands.on|in action)\b/.test(t)) return "demo";
  return "other";
}

export function guessExam(text: string): boolean {
  return /\b(ap|ib|sat|act|mcat|gcse|a.level|regents|exam|test prep|review|final|midterm|practice (questions|problems)|unit \d+)\b/i.test(text);
}

export function heuristicRank(query: string, candidates: Candidate[]): VideoResult[] {
  const q = words(query);
  return candidates
    .map((c) => {
      const text = `${c.title} ${c.snippet ?? ""}`;
      const titleWords = new Set(words(c.title));
      const allWords = new Set(words(text));
      const titleHits = q.filter((w) => titleWords.has(w)).length;
      const anyHits = q.filter((w) => allWords.has(w)).length;
      let score = q.length ? (titleHits * 2 + anyHits) / (q.length * 3) : 0.5;
      // Reddit threads are often text. Only keep ones that look like they share a video.
      if (c.platform === "reddit" && !/\b(video|youtube|animation|watch|clip)\b/i.test(text)) score *= 0.2;
      if (c.platform === "web") score *= 0.8;
      return {
        ...c,
        relevance: Math.round(Math.min(1, score) * 100),
        level: guessLevel(text),
        style: guessStyle(text),
        examFocused: guessExam(text),
        why: null,
      };
    })
    .filter((r) => r.relevance >= 25)
    .sort((a, b) => b.relevance - a.relevance);
}
