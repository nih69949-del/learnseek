import type { Metadata } from "next";
import { Suspense } from "react";
import SearchView from "@/components/SearchView";

export async function generateMetadata({ searchParams }: PageProps<"/search">): Promise<Metadata> {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.slice(0, 80) : "";
  return { title: query ? `${query} videos` : "Search" };
}

export default function SearchPage() {
  return (
    <Suspense fallback={null}>
      <SearchView />
    </Suspense>
  );
}
