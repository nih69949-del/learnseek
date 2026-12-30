import type { FeedPrefs } from "./local";
import type { Subject } from "./feedVideos";

// Picks what comes next on the For You page. Runs in the browser, so nobody's taste leaves their device.

export type FeedItem = { id: string; subject: Subject | null; title: string; creator: string; short: boolean; reason?: string };
export type Hint = { text: string; from: "search" | "study" | "save" };

const SUBJECT_WORDS: Record<Subject, RegExp> = {
  Biology: /\b(bio(logy)?|cells?|dna|rna|genes?|genetics?|mitosis|meiosis|photosynthesis|respiration|krebs|atp|enzymes?|osmosis|evolution|ecology|protein|bacteria|virus(es)?)\b/i,
  Chemistry: /\b(chem(istry)?|bonds?|bonding|moles?|stoichiometry|reactions?|sn1|sn2|acids?|bases?|periodic|orbitals?|redox|organic|titration|equilibrium)\b/i,
  Physics: /\b(physics|forces?|motion|gravity|energy|momentum|electric(ity|al)?|circuits?|magnet(ism|ic)?|waves?|quantum|relativity|velocity|kinematics)\b/i,
  Math: /\b(math|algebra|calculus|derivatives?|integrals?|integration|limits?|geometry|trig(onometry)?|quadratics?|equations?|fractions?|matrix|matrices|vectors?|statistics|probability|functions?|radicals?)\b/i,
  Space: /\b(space|astronomy|planets?|stars?|galax(y|ies)|black holes?|solar system|moon|sun|universe)\b/i,
  "Human body": /\b(anatomy|physiology|heart|lungs?|immune|nervous system|muscles?|digest(ion|ive)|blood|neurons?|action potentials?|hormones?|health|medicine)\b/i,
  Psychology: /\b(psych(ology)?|memory|brain|behaviou?r|sleep|dreams?|emotions?|conditioning)\b/i,
  History: /\b(history|wars?|ww1|ww2|revolution|empire|ancient|rome|roman|colonial|president|civil)\b/i,
  Economics: /\b(econ(omics)?|supply|demand|inflation|gdp|market|money|finance|fiscal|monetary|stocks?)\b/i,
  Coding: /\b(cod(e|ing)|program(ming)?|python|java(script)?|html|css|sql|algorithms?|computer science|recursion|react|git|ai|machine learning)\b/i,
  Engineering: /\b(engineer(ing)?|engines?|motors?|robot(s|ics)?|bridges?|machines?|chips?|transmission)\b/i,
  English: /\b(english|essays?|thesis|grammar|commas?|literature|writing|poetry|novel|rhetoric(al)?|shakespeare)\b/i,
  "Study skills": /\b(study(ing)?|notes?|focus|procrastinat\w*|exam tips|flashcards?|memorize)\b/i,
};

const STOP = new Set(["the", "and", "how", "what", "why", "does", "for", "with", "work", "works", "are", "vs", "from", "explained", "video", "videos"]);
const tokens = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w));

/** Next few videos: what you like first, mixed up so it never gets stuck on one subject or channel. */
export function pickNext(pool: FeedItem[], prefs: FeedPrefs, hints: Hint[], shown: FeedItem[], n: number): FeedItem[] {
  const used = new Set(shown.map((v) => v.id));
  const seen = new Map(prefs.seen.map((id, i) => [id, i]));
  const h = hints.map((x) => ({ ...x, t: tokens(x.text), subjects: (Object.keys(SUBJECT_WORDS) as Subject[]).filter((s) => SUBJECT_WORDS[s].test(x.text)) }));

  const scored = pool.filter((v) => !used.has(v.id)).map((v) => {
    let score = Math.random() * 1.6;
    let reason = v.reason;
    if (v.reason) score += 3;
    if (v.subject && prefs.subjects.includes(v.subject)) {
      score += 3;
      reason ??= `Because you picked ${v.subject}`;
    }
    const w = v.subject ? (prefs.subjectScore[v.subject] ?? 0) : 0;
    score += w * 0.6 + (prefs.creatorScore[v.creator] ?? 0) * 0.8;
    if (w >= 2) reason ??= `Because you watch ${v.subject}`;
    const title = new Set(tokens(v.title));
    let best = 0;
    for (const x of h) {
      const hit = x.t.filter((t) => title.has(t)).length;
      const s = hit ? 2.5 + hit : v.subject && x.subjects.includes(v.subject) ? 1.5 : 0;
      if (s > best) {
        best = s;
        // A match on the actual words explains the pick better than the subject does.
        if (hit) reason = x.from === "search" ? `Because you searched “${x.text}”` : x.from === "study" ? `On your study list: ${x.text}` : `Because you saved ${x.text} videos`;
        else reason ??= `Because you looked up “${x.text}”`;
      }
    }
    score += best;
    // Already watched ones come back only when nothing new is left, oldest first.
    const s = seen.get(v.id);
    if (s !== undefined) score -= 50 + s * 0.05;
    return { v: { ...v, reason }, score };
  });

  const out: FeedItem[] = [];
  const recent = shown.slice(-3);
  while (out.length < n && scored.length) {
    const last = [...recent, ...out].slice(-3);
    // Every fifth pick is something different, so new interests can show up.
    const surprise = (shown.length + out.length) % 5 === 4;
    let at = 0;
    let top = -Infinity;
    scored.forEach((x, i) => {
      let s = surprise && x.score > -20 ? Math.random() * 3 : x.score;
      if (x.v.subject && last.at(-1)?.subject === x.v.subject) s -= 1.5;
      if (x.v.subject && last.length > 1 && last.slice(-2).every((l) => l.subject === x.v.subject)) s -= 4;
      if (last.some((l) => l.creator === x.v.creator)) s -= 2;
      if (s > top) { top = s; at = i; }
    });
    const [picked] = scored.splice(at, 1);
    out.push(surprise && !picked.v.reason ? { ...picked.v, reason: "Something different" } : picked.v);
  }
  return out;
}
