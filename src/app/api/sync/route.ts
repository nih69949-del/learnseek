import { NextResponse } from "next/server";

// Vercel's free scheduler opens this once a day (see vercel.json). It starts the library
// refresh on Supabase, which limits itself to one run every 10 minutes and needs no input.
const URL_ = process.env.LEARNSEEK_SUPABASE_URL || "https://mgflfvmvxhflcmdbpwqe.supabase.co";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET() {
  try {
    // The refresh keeps going on Supabase after we stop waiting.
    const r = await fetch(`${URL_}/functions/v1/learnseek-sync`, { method: "POST", cache: "no-store", signal: AbortSignal.timeout(20_000) });
    return NextResponse.json({ started: r.ok });
  } catch (e) {
    return NextResponse.json({ started: (e as Error).name === "TimeoutError" });
  }
}
