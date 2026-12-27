// Turns pasted notes into a study guide: key terms, main points and practice questions.
// Plain rules that run in the browser. It only reorganizes what the student wrote and
// never makes up facts; anything missing is left blank for them to fill in.

import { ADMIN } from "./topics";

export type Term = { term: string; def: string };
export type Section = { name: string; terms: Term[]; points: string[] };
export type Question = { q: string; a: string };
export type Guide = { id: string; title: string; updated: string; sections: Section[]; questions: Question[] };

export const MAX_NOTES = 20000;
const MAX_ITEMS = 120;
const NOT_A_TERM = /^(this|that|it|they|these|those|there|here|he|she|we|you|i|what|which|who|when|where|why|how|if|because|so|but|and|also|note|remember|example|examples|ex|e\.g|one|some|most|many|all|both|each|another|then|now|today)\b/i;
const PLURAL_VERB = /^(are|were)$/i;

const tidy = (s: string) => s.replace(/\*\*|__|`/g, "").replace(/\s+/g, " ").trim();
// Leaves math like "x = 5" alone.
const cap = (s: string) => (/^[a-z][a-z]/.test(s) ? s.charAt(0).toUpperCase() + s.slice(1) : s);
const words = (s: string) => s.split(" ").filter(Boolean).length;
/** "Osmosis" -> "osmosis", but names and short forms like "ATP" keep their capitals. */
const lower = (s: string) => (/^(The|A|An)\s/.test(s) || (/^[A-Z][a-z]/.test(s) && !/\s[A-Z]/.test(s)) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
const noArticle = (s: string) => s.replace(/^(the|a|an)\s+/i, "");

function splitSentences(line: string): string[] {
  // A period only ends a sentence when a capital letter follows, so "3.5" and "e.g. salt" stay whole.
  return line.split(/(?<=[.!?])\s+(?=[A-Z"“(])/).map((s) => s.trim()).filter(Boolean);
}

/** "Osmosis: ...", "Osmosis - ..." or "Osmosis is ..." */
function findTerm(s: string): (Term & { ask: string }) | null {
  const marked = s.match(/^(.{2,60}?)(?:\s*[:=→]\s+|\s+[-–—]\s+)(.{3,})$/);
  if (marked && words(marked[1]) <= 7 && !NOT_A_TERM.test(marked[1]) && !/\b(is|are|was|were)\b/i.test(marked[1])) {
    const term = cap(marked[1].trim());
    return { term, def: marked[2].trim(), ask: words(term) === 1 ? `What is ${lower(term)}?` : `Define: ${term}` };
  }
  const said = s.match(/^(.{2,50}?)\s+(is|are|was|were|means|refers to|is called)\s+(.{6,})$/i);
  if (said) {
    const term = noArticle(said[1].trim());
    if (words(term) <= 4 && !NOT_A_TERM.test(said[1]) && !/[,;]/.test(term) && !/^not\b/i.test(said[3])) {
      return { term: cap(term), def: said[3].trim(), ask: `What ${PLURAL_VERB.test(said[2]) ? "are" : "is"} ${lower(said[1].trim())}?` };
    }
  }
  return null;
}

function heading(raw: string, line: string): string | null {
  if (/^\s*#{1,6}\s+\S/.test(raw)) return line;
  if (/^(unit|chapter|ch|lesson|section|topic|part|module)\.?\s*\d+/i.test(line) && words(line) <= 12) return line;
  if (/:$/.test(line) && words(line) <= 8) return line.replace(/:$/, "");
  if (/[A-Z]{3}/.test(line) && line === line.toUpperCase() && words(line) >= 2 && words(line) <= 8) return line;
  return null;
}

/** Hides a term or a number so a fact becomes a fill-in-the-blank. */
function blank(point: string, terms: string[]): Question | null {
  for (const t of [...terms].sort((a, b) => b.length - a.length)) {
    if (t.length < 4) continue;
    const at = point.toLowerCase().indexOf(t.toLowerCase());
    if (at < 0 || /[a-z0-9]/i.test(point[at - 1] ?? " ")) continue;
    if (/[a-z0-9]/i.test(point[at + t.length] ?? " ")) continue;
    return { q: `${point.slice(0, at)}_____${point.slice(at + t.length)}`, a: point.slice(at, at + t.length) };
  }
  const n = point.match(/(?<![\w.])\d[\d,.]*\d%?|(?<![\w.])\d+%?(?![\w.]*\d)/);
  if (n && n.index !== undefined && words(point) >= 5) return { q: `${point.slice(0, n.index)}_____${point.slice(n.index + n[0].length)}`, a: n[0] };
  return null;
}

export function buildGuide(notes: string, title: string): Omit<Guide, "id" | "updated"> | null {
  const sections: Section[] = [{ name: "", terms: [], points: [] }];
  const asked: Question[] = [];
  const made: Question[] = [];
  const seen = new Set<string>();
  let count = 0;

  for (const raw of notes.slice(0, MAX_NOTES).split(/\r?\n|•/)) {
    const line = tidy(raw.replace(/^[\s>*#\-–—◦▪·]+/, "").replace(/^\(?(\d{1,3}|[a-z]|[ivx]{1,4})[.)]\s+/i, ""));
    if (line.length < 2 || /^[\d\W]+$/.test(line)) continue;
    // Skip class chores: "Homework due Friday", "Quiz: Tuesday". Longer sentences are kept, since they may be real notes.
    if (words(line) <= 7 && !line.endsWith("?") && ADMIN.test(line)) continue;
    const h = heading(raw, line);
    if (h) {
      sections.push({ name: h, terms: [], points: [] });
      continue;
    }
    const here = sections[sections.length - 1];
    const whole = /^.{2,60}?(\s*[:=→]\s+|\s+[-–—]\s+)/.test(line) ? findTerm(line) : null;
    for (const s of whole ? [line] : splitSentences(line)) {
      const key = s.toLowerCase();
      if (seen.has(key) || count >= MAX_ITEMS) continue;
      seen.add(key);
      count++;
      if (s.endsWith("?")) {
        asked.push({ q: s, a: "" });
        continue;
      }
      const t = findTerm(s);
      if (t) {
        const same = here.terms.find((x) => x.term.toLowerCase() === t.term.toLowerCase());
        if (same) {
          if (same.def) here.points.push(s);
          else same.def = cap(t.def);
          continue;
        }
        here.terms.push({ term: t.term, def: cap(t.def) });
        made.push({ q: t.ask, a: cap(t.def) });
      } else if (words(s) <= 4 && !/[.!]$/.test(s)) {
        here.terms.push({ term: cap(s), def: "" });
      } else {
        here.points.push(s);
      }
    }
  }

  const kept = sections.filter((s) => s.terms.length || s.points.length);
  if (!kept.length && !asked.length) return null;
  const terms = kept.flatMap((s) => s.terms.map((t) => t.term));
  const blanks = kept.flatMap((s) => s.points).map((p) => blank(p, terms)).filter((q): q is Question => q !== null);
  const name = title.trim().slice(0, 80) || kept.find((s) => s.name)?.name.slice(0, 80) || "My study guide";
  if (kept.length === 1 && kept[0].name === name) kept[0].name = "";
  return {
    title: name,
    sections: kept,
    questions: [...asked, ...made, ...blanks].slice(0, 60),
  };
}

export type Card = { front: string; back: string };
/** Flashcards: every term with a meaning, plus every question with an answer that isn't just that term again. */
export function cardsFor(g: Guide): Card[] {
  const cards = g.sections.flatMap((s) => s.terms).filter((t) => t.term.trim() && t.def.trim()).map((t) => ({ front: t.term, back: t.def }));
  const backs = new Set(cards.map((c) => c.back.trim().toLowerCase()));
  for (const q of g.questions) if (q.q.trim() && q.a.trim() && !backs.has(q.a.trim().toLowerCase())) cards.push({ front: q.q, back: q.a });
  return cards;
}

export function guideText(g: Guide): string {
  const out = [g.title, ""];
  for (const s of g.sections) {
    if (s.name) out.push(s.name.toUpperCase());
    for (const t of s.terms) out.push(`${t.term}: ${t.def || "________"}`);
    for (const p of s.points) out.push(`- ${p}`);
    out.push("");
  }
  if (g.questions.length) {
    out.push("PRACTICE QUESTIONS");
    g.questions.forEach((q, i) => out.push(`${i + 1}. ${q.q}`));
    out.push("", "ANSWERS");
    g.questions.forEach((q, i) => out.push(`${i + 1}. ${q.a || "________"}`));
  }
  return out.join("\n").trim() + "\n";
}
