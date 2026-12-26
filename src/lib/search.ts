import "server-only";
import type { Candidate } from "./candidate";
import { aiRank, planQuery } from "./ai";
import { demoResults } from "./demo";
import { heuristicRank } from "./heuristics";
import { searchYouTube } from "./providers/youtube";
import { searchSite, searchVideoTab } from "./providers/serper";
import type { Platform, SearchResponse } from "./types";

export class RefusedError extends Error {}

export async function runSearch(rawQuery: string): Promise<SearchResponse> {
  const query = rawQuery.trim();
  const ytKey = process.env.YOUTUBE_API_KEY;
  const serperKey = process.env.SERPER_API_KEY;

  const plan = await planQuery(query);
  if (plan?.refused) throw new RefusedError("That search isn't something LearnSeek can help with.");
  const effective = plan?.corrected ?? query;
  const terms = plan?.terms ?? [effective];
  const topic = plan?.topic ?? effective;

  if (!ytKey && !serperKey) {
    return { query, correctedQuery: plan?.corrected ?? null, topic, results: demoResults(effective), sources: [], mode: "demo", aiRanked: false };
  }

  // Ask every source at once. A source that fails just adds nothing.
  const jobs: Promise<Candidate[]>[] = [];
  if (ytKey) jobs.push(searchYouTube(terms[0], ytKey));
  if (serperKey) {
    jobs.push(searchVideoTab(terms[0], serperKey));
    if (terms[1]) jobs.push(searchVideoTab(terms[1], serperKey));
    jobs.push(searchSite(terms[0], "tiktok.com", serperKey));
    jobs.push(searchSite(terms[0], "reddit.com", serperKey));
  }
  const settled = await Promise.allSettled(jobs);
  const lists = settled.map((s) => {
    if (s.status === "rejected") console.error("source failed", s.reason);
    return s.status === "fulfilled" ? s.value : [];
  });

  const candidates = interleave(lists).slice(0, 45);
  const ranked = (await aiRank(effective, candidates)) ?? heuristicRank(effective, candidates);
  const sources = [...new Set(ranked.map((r) => r.platform))] as Platform[];

  return {
    query,
    correctedQuery: plan?.corrected ?? null,
    topic,
    results: ranked.slice(0, 36),
    sources,
    mode: "live",
    aiRanked: ranked.some((r) => r.why !== null),
  };
}

/** Takes one from each source in turn so no single source crowds out the rest, and merges duplicates. */
function interleave(lists: Candidate[][]): Candidate[] {
  const out = new Map<string, Candidate>();
  const longest = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < longest; i++) {
    for (const list of lists) {
      const c = list[i];
      if (!c || !c.title) continue;
      const existing = out.get(c.id);
      out.set(c.id, existing ? merge(existing, c) : c);
    }
  }
  return [...out.values()];
}

function merge(a: Candidate, b: Candidate): Candidate {
  return {
    ...a,
    creator: a.creator ?? b.creator,
    thumbnail: a.thumbnail ?? b.thumbnail,
    durationSec: a.durationSec ?? b.durationSec,
    views: a.views ?? b.views,
    published: a.published ?? b.published,
    snippet: a.snippet ?? b.snippet,
    subscribers: a.subscribers ?? b.subscribers,
  };
}
