import { NextResponse } from "next/server";
import { RefusedError, runSearch } from "@/lib/search";
import { LIMITS } from "@/lib/types";

// GET /api/search?q=...
// Responses are cached at Vercel's edge for a day, keyed by the exact URL, so the
// same search from anyone costs no API quota. The page normalizes queries
// (trimmed, lowercased, single spaces) to make cache hits more likely.

export const maxDuration = 30;

// Light per-instance limit so one person can't burn the daily quota.
const hits = new Map<string, { count: number; reset: number }>();
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 12;

function limited(ip: string): boolean {
  const now = Date.now();
  const entry = hits.get(ip);
  if (!entry || entry.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    if (hits.size > 5000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
    return false;
  }
  entry.count++;
  return entry.count > MAX_PER_WINDOW;
}

export async function GET(request: Request) {
  const q = (new URL(request.url).searchParams.get("q") ?? "").replace(/\s+/g, " ").trim();
  if (q.length < 2) return NextResponse.json({ error: "Type what you want to learn." }, { status: 400 });
  if (q.length > LIMITS.queryLength) return NextResponse.json({ error: "That search is too long. Try a shorter one." }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) {
    return NextResponse.json({ error: "Slow down a little. Try again in a minute." }, { status: 429, headers: { "Retry-After": "60" } });
  }

  try {
    const data = await runSearch(q);
    const cache = data.mode === "live" && data.results.length > 0
      ? "public, s-maxage=86400, stale-while-revalidate=604800"
      : "no-store";
    return NextResponse.json(data, { headers: { "Cache-Control": cache } });
  } catch (err) {
    if (err instanceof RefusedError) return NextResponse.json({ error: err.message }, { status: 422 });
    console.error("search failed", err);
    return NextResponse.json({ error: "Search is having trouble right now. Try again in a moment." }, { status: 502 });
  }
}
