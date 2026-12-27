import type { Metadata } from "next";
import SharedListView from "@/components/SharedListView";

export const metadata: Metadata = { title: "Shared videos", robots: { index: false } };

export default function ListPage() {
  return (
    <div className="saved-page">
      <SharedListView />
    </div>
  );
}
