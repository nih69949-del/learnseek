import type { Metadata } from "next";
import { Suspense } from "react";
import SearchView from "@/components/SearchView";
import GoogleSearchView from "@/components/GoogleSearchView";

// Google's free search box is the main engine. The API-based search only runs if it isn't set up.
const useGoogle = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CSE_ID || process.env.NEXT_PUBLIC_CSE_SCRIPT_URL);

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 80) : "";
  return { title: query ? `${query} videos` : "Search" };
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      {useGoogle ? <GoogleSearchView /> : <SearchView />}
    </Suspense>
  );
}
