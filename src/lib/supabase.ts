// The key is Supabase's publishable key: public by design. It can only call LearnSeek's
// own database functions; the tables themselves are locked.
const URL_ = process.env.LEARNSEEK_SUPABASE_URL || "https://mgflfvmvxhflcmdbpwqe.supabase.co";
const KEY = process.env.LEARNSEEK_SUPABASE_KEY || "sb_publishable_nu9ApXDgyY_EJCjOAsaMRg_IYjsiEzr";

export async function rpc<T>(fn: string, body: unknown): Promise<T> {
  const res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: KEY, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw new Error(`${fn} ${res.status}`);
  return (await res.json()) as T;
}
