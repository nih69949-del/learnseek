import type { Metadata } from "next";
import ForYou from "@/components/ForYou";
import { checkedVideos } from "@/lib/feedCheck";

export const metadata: Metadata = {
  title: "For you",
  description: "Scroll through short, clear videos picked for what you’re learning.",
};
export const revalidate = 86400;

export default async function ForYouPage() {
  return <ForYou videos={await checkedVideos()} />;
}
