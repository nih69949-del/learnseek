import { NextResponse } from "next/server";

// Counts unique visitors. Each browser makes up a random id once and sends it here;
// the database keeps only that id and the time it was first seen.
// The key below is Supabase's publishable key: it is meant to be public, and it can
// only call the two counter functions (the table itself is locked).

const SUPABASE_URL = process.env.LEARNSEEK_SUPABASE_URL || "https://mgflfvmvxhflcmdbpwqe.supabase.co";
const SUPABASE_KEY = process.env.LEARNSEEK_SUPABASE_KEY || "sb_publishable_nu9ApXDgyY_EJCjOAsaMRg_IYjsiEzr";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

async function rpc(fn: string, body: unknown): Promise<number> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`counter ${res.status}`);
  return Number(await res.json());
}

const hits = new Map<string, number>();

export async function GET() {
  try {
    const count = await rpc("learnseek_visitor_count", {});
    return NextResponse.json({ count }, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=300" } });
  } catch {
    return NextResponse.json({ count: null }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if ((hits.get(ip) ?? 0) > now) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  hits.set(ip, now + 10_000);
  if (hits.size > 5000) for (const [k, v] of hits) if (v < now) hits.delete(k);

  const body = (await request.json().catch(() => ({}))) as { id?: string };
  if (!body.id || !UUID.test(body.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  try {
    const count = await rpc("learnseek_visit", { visitor: body.id });
    return NextResponse.json({ count }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ count: null }, { status: 503 });
  }
}
