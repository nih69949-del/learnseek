import { NextResponse } from "next/server";
import { rpc } from "@/lib/supabase";
import { LIMITS, type Level, type Style, type VideoResult } from "@/lib/types";
import { videoFromLink } from "@/lib/video";

// Searches LearnSeek's own list of YouTube lessons: no Google, no ads, real length and
// level filters. Called without q, it only says whether the library has anything in it.

type Row = {
  id: string; title: string; description: string | null; thumbnail: string | null; durationSec: number | null;
  views: number | null; creator: string | null; subscribers: number | null; level: Level; style: Style; exam: boolean;
};

const pick = (v: string | null, allowed: string[]) => (v && allowed.includes(v) ? v : null);
// Words people add to questions that rarely appear in video titles.
const FILLER = /\b(how|why|what|does|do|is|are|works?|working|explain(ed|s)?|explanation|videos?|tutorials?|learn(ing)?|understand(ing)?|means?|help|me|with|please|vs|versus|to)\b/gi;

export async function GET(request: Request) {
  const p = new URL(request.url).searchParams;
  const raw = (p.get("q") ?? "").replace(/\s+/g, " ").trim().slice(0, LIMITS.queryLength);
  const words = raw.replace(/[^\p{L}\p{N}\s+#-]/gu, " ").replace(FILLER, " ").replace(/\s+/g, " ").trim();
  const offset = Math.min(Math.max(Number(p.get("offset")) || 0, 0), 480);
  try {
    const data = await rpc<{ library: number; results: Row[] }>("learnseek_search", {
      p_q: words.length >= 2 ? words : raw,
      p_length: pick(p.get("length"), ["short", "medium", "long"]),
      p_level: pick(p.get("level"), ["beginner", "intermediate", "advanced"]),
      p_style: pick(p.get("style"), ["animation", "whiteboard", "lecture", "demo"]),
      p_exam: p.get("exam") === "1",
      p_gems: p.get("gems") === "1",
      p_sort: pick(p.get("sort"), ["best", "shortest", "views"]) ?? "best",
      p_offset: offset,
    });
    const results: VideoResult[] = data.results.map((r) =>
      videoFromLink(`https://www.youtube.com/watch?v=${r.id}`, r.title, {
        creator: r.creator, thumbnail: r.thumbnail, durationSec: r.durationSec, views: r.views,
        subscribers: r.subscribers, snippet: r.description, level: r.level, style: r.style, exam: r.exam,
      }));
    return NextResponse.json({ ready: data.library > 0, results }, {
      headers: { "Cache-Control": `public, s-maxage=${data.library > 0 ? 3600 : 300}, stale-while-revalidate=86400` },
    });
  } catch {
    // Not set up yet, or the database is down: the page falls back to the Google search.
    return NextResponse.json({ ready: false, results: [] }, { headers: { "Cache-Control": "public, s-maxage=60" } });
  }
}
