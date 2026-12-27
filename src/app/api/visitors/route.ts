import { NextResponse } from "next/server";
import { rpc as call } from "@/lib/supabase";

// People counter. Each browser makes up a random id once and checks in about once a minute
// while a LearnSeek tab is open and visible. The database keeps only that id and when it
// was last seen: "total" = every browser ever seen, "active" = checked in recently.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

type Counts = { total: number; active: number };

async function rpc(fn: string, body: unknown): Promise<Counts> {
  const d = await call<Counts>(fn, body);
  return { total: Number(d.total), active: Number(d.active) };
}

// One check-in per browser id every 40s at most, so a pile of open tabs costs nothing extra.
const lastPing = new Map<string, number>();

export async function GET() {
  try {
    return NextResponse.json(await rpc("learnseek_counts", {}), {
      headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60" },
    });
  } catch {
    return NextResponse.json({ total: null, active: null }, { status: 503 });
  }
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { id?: string };
  if (!body.id || !UUID.test(body.id)) return NextResponse.json({ error: "Bad id" }, { status: 400 });
  const now = Date.now();
  const fn = (lastPing.get(body.id) ?? 0) > now ? "learnseek_counts" : "learnseek_ping";
  if (fn === "learnseek_ping") lastPing.set(body.id, now + 40_000);
  if (lastPing.size > 20000) for (const [k, v] of lastPing) if (v < now) lastPing.delete(k);
  try {
    return NextResponse.json(await rpc(fn, fn === "learnseek_ping" ? { visitor: body.id } : {}), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ total: null, active: null }, { status: 503 });
  }
}
