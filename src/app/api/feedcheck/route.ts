import { checkedVideos } from "@/lib/feedCheck";
import { FEED_VIDEOS } from "@/lib/feedVideos";
export const revalidate = 86400;
export async function GET() {
  const ok = await checkedVideos();
  const have = new Set(ok.map((v) => v.id));
  return new Response(ok.map((v) => [v.id, v.subject, v.title, v.creator].join(" | ")).join("\n") + "\n\nDROPPED\n" + FEED_VIDEOS.filter((v) => !have.has(v.id)).map((v) => [v.id, v.title, v.creator].join(" | ")).join("\n"));
}
