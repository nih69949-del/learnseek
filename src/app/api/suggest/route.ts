import { NextResponse } from "next/server";

// Saves a suggestion through a Supabase function that can only add rows (the table is locked).
const SUPABASE_URL = process.env.LEARNSEEK_SUPABASE_URL || "https://mgflfvmvxhflcmdbpwqe.supabase.co";
const SUPABASE_KEY = process.env.LEARNSEEK_SUPABASE_KEY || "sb_publishable_nu9ApXDgyY_EJCjOAsaMRg_IYjsiEzr";
const KINDS = new Set(["idea", "problem", "other"]);
const recent = new Map<string, number>();

// Emails the site owner through a private Zapier web address, kept in Vercel's
// settings (LEARNSEEK_SUGGEST_WEBHOOK), never in this public code. The suggestion is
// already saved, so a failed email never fails the visitor's request.
async function notifyOwner(text: string, kind: string, contact: string) {
  const url = process.env.LEARNSEEK_SUGGEST_WEBHOOK;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        text,
        contact,
        sentAt: new Date().toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }),
      }),
      signal: AbortSignal.timeout(4000),
    });
  } catch {}
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as { text?: string; kind?: string; contact?: string; website?: string };
  // Hidden field that people never see; bots fill it in.
  if (body.website) return NextResponse.json({ ok: true });
  const text = (body.text ?? "").trim();
  if (text.length < 3) return NextResponse.json({ error: "Write a little more first." }, { status: 400 });
  if (text.length > 1000) return NextResponse.json({ error: "Keep it under 1,000 characters." }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if ((recent.get(ip) ?? 0) > now) return NextResponse.json({ error: "Thanks! Give it a minute before sending another." }, { status: 429 });
  recent.set(ip, now + 30_000);
  if (recent.size > 5000) for (const [k, v] of recent) if (v < now) recent.delete(k);

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/learnseek_suggest`, {
      method: "POST",
      headers: { apikey: SUPABASE_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        p_text: text,
        p_kind: KINDS.has(body.kind ?? "") ? body.kind : "idea",
        p_contact: (body.contact ?? "").trim().slice(0, 120),
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok || (await res.json()) !== true) throw new Error("not saved");
    await notifyOwner(text, KINDS.has(body.kind ?? "") ? body.kind! : "idea", (body.contact ?? "").trim().slice(0, 120));
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Couldn't send that right now. Try again in a moment." }, { status: 502 });
  }
}
