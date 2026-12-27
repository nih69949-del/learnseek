// Fills and refreshes LearnSeek's video library from the official YouTube Data API.
// Calling this address starts at most one run every 10 minutes, and it takes no input,
// so it needs no password. YOUTUBE_API_KEY is a Supabase secret, never in this code.

declare const Deno: { env: { get(n: string): string | undefined }; serve(h: () => Promise<Response>): void };

const YT = Deno.env.get("YOUTUBE_API_BASE") ?? "https://www.googleapis.com/youtube/v3";
const MAX_VIDEOS = 60_000; // keeps the free database comfortably under its size limit
const MAX_CALLS = 2_500; // YouTube allows 10,000 a day
const RUN_MS = 100_000;

type Plan = {
  videos: number; stale: string[]; resolve: { handle: string; expect: string }[];
  channels: { id: string; uploads: string; style: string; level: string; next: string | null; backfilled: boolean; due: boolean }[];
};
// deno-lint-ignore no-explicit-any
type Item = any;

async function db<T>(fn: string, body: unknown = {}): Promise<T> {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const r = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${fn}: ${r.status} ${(await r.text()).slice(0, 200)}`);
  const t = await r.text();
  return (t ? JSON.parse(t) : null) as T;
}

let calls = 0;
class QuotaError extends Error {}
async function yt(path: string, params: Record<string, string>): Promise<{ items?: Item[]; nextPageToken?: string } | null> {
  calls++;
  const r = await fetch(`${YT}/${path}?${new URLSearchParams(params)}`, { headers: { "X-Goog-Api-Key": Deno.env.get("YOUTUBE_API_KEY")! } });
  if (r.status === 404) return null;
  if (!r.ok) throw new QuotaError(`YouTube said ${r.status}: ${(await r.text()).slice(0, 200)}`);
  return await r.json();
}

function seconds(iso: string): number {
  const m = iso?.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
  return m ? (+(m[1] ?? 0)) * 86400 + (+(m[2] ?? 0)) * 3600 + (+(m[3] ?? 0)) * 60 + (+(m[4] ?? 0)) : 0;
}

function toRow(v: Item, style: string, level: string) {
  const s = v.snippet;
  const t = s.title as string;
  return {
    id: v.id, title: t.slice(0, 200), description: (s.description ?? "").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().slice(0, 400),
    thumbnail: s.thumbnails?.medium?.url ?? null, duration_sec: seconds(v.contentDetails?.duration),
    views: v.statistics?.viewCount ? Number(v.statistics.viewCount) : null, published_at: s.publishedAt,
    level: /\b(intro(duction)?( to)?|basics?|beginners?|for kids|made easy|simple)\b/i.test(t) ? "beginner" : /\b(advanced|graduate|phd|rigorous|proof of)\b/i.test(t) ? "advanced" : level,
    style: /\banimat(ed|ion)\b/i.test(t) ? "animation" : /\b(experiments?|demo(nstration)?|lab)\b/i.test(t) ? "demo" : /\blecture\b/i.test(t) ? "lecture" : style,
    exam: /\b(exam|review|cram|FRQ|DBQ|AP |MCAT|SAT|ACT math|GCSE|A.?Level|IB |study guide|practice (test|problems?))/i.test(t),
  };
}

/** Full details for up to 50 videos. Skips private, live and non-embeddable ones. */
async function details(ids: string[], style = "other", level = "intermediate") {
  if (!ids.length) return [];
  const d = await yt("videos", { part: "snippet,contentDetails,statistics,status", id: ids.join(","), maxResults: "50" });
  return (d?.items ?? [])
    .filter((v) => v.status?.privacyStatus === "public" && v.status?.embeddable !== false && v.snippet?.liveBroadcastContent === "none" && seconds(v.contentDetails?.duration) >= 20)
    .map((v) => toRow(v, style, level));
}

async function page(c: Plan["channels"][number], token: string | null) {
  const p = await yt("playlistItems", { part: "contentDetails", playlistId: c.uploads, maxResults: "50", ...(token ? { pageToken: token } : {}) });
  const ids = (p?.items ?? []).map((i) => i.contentDetails.videoId as string);
  return { rows: await details(ids, c.style, c.level), next: p?.nextPageToken ?? null };
}

async function run() {
  calls = 0;
  const end = Date.now() + RUN_MS;
  const ok = () => Date.now() < end && calls < MAX_CALLS;
  let plan = await db<Plan>("learnseek_sync_plan");
  let total = plan.videos;

  // 1. Look up new channels. The name must match, so a mistyped handle never brings in a stranger's videos.
  for (const r of plan.resolve) {
    if (!ok()) break;
    const c = (await yt("channels", { part: "snippet,contentDetails,statistics", forHandle: `@${r.handle}` }))?.items?.[0];
    const good = c && c.snippet.title.toLowerCase().includes(r.expect.toLowerCase());
    await db("learnseek_sync_channel", { p: good
      ? { handle: r.handle, id: c.id, title: c.snippet.title, uploads: c.contentDetails.relatedPlaylists.uploads, subscribers: c.statistics.hiddenSubscriberCount ? null : Number(c.statistics.subscriberCount) }
      : { handle: r.handle, error: c ? `name was ${c.snippet.title}` : "not found" } });
  }
  if (plan.resolve.length) plan = await db<Plan>("learnseek_sync_plan");

  // 2. Subscriber counts, 50 channels at a time.
  for (let i = 0; i < plan.channels.length && ok(); i += 50) {
    const d = await yt("channels", { part: "snippet,statistics", id: plan.channels.slice(i, i + 50).map((c) => c.id).join(",") , maxResults: "50" });
    for (const c of d?.items ?? []) await db("learnseek_sync_channel", { p: { id: c.id, title: c.snippet.title, subscribers: c.statistics.hiddenSubscriberCount ? null : Number(c.statistics.subscriberCount) } });
  }

  // 3. Refresh older entries (YouTube's rules: stored details can't be more than 30 days old).
  for (let i = 0; i < plan.stale.length && ok(); i += 50) {
    const asked = plan.stale.slice(i, i + 50);
    await db("learnseek_sync_refresh", { p_asked: asked, p_videos: await details(asked) });
  }

  // 4. New uploads.
  for (const c of plan.channels) {
    if (!ok()) break;
    if (!c.due) continue;
    const { rows } = await page(c, null);
    await db("learnseek_sync_videos", { p_channel: c.id, p_videos: rows, p_next: null, p_backfill: false });
  }

  // 5. Older videos, one page per channel in turn so every subject fills up evenly.
  let queue = plan.channels.filter((c) => !c.backfilled);
  while (queue.length && ok() && total < MAX_VIDEOS) {
    const again: typeof queue = [];
    for (let i = 0; i < queue.length && ok() && total < MAX_VIDEOS; i += 4) {
      await Promise.all(queue.slice(i, i + 4).map(async (c) => {
        const { rows, next } = await page(c, c.next);
        await db("learnseek_sync_videos", { p_channel: c.id, p_videos: rows, p_next: next, p_backfill: true });
        total += rows.length;
        if (next) again.push({ ...c, next });
      }));
    }
    queue = again;
  }
  return { ok: true, videos: total, youtubeCalls: calls };
}

Deno.serve(async () => {
  try {
    if (!Deno.env.get("YOUTUBE_API_KEY")) return Response.json({ ok: false, why: "YouTube key not added yet" });
    if (!(await db<boolean>("learnseek_sync_claim"))) return Response.json({ ok: true, why: "Ran less than 10 minutes ago" });
    return Response.json(await run());
  } catch (e) {
    console.error(e);
    return Response.json({ ok: false, why: e instanceof QuotaError ? "YouTube refused the request, see the logs" : "Sync failed, see the logs" }, { status: 500 });
  }
});
