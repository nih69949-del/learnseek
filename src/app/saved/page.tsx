import type { Metadata } from "next";
import SavedList from "@/components/SavedList";

export const metadata: Metadata = { title: "Saved videos" };

export default function SavedPage() {
  return (
    <div className="saved-page">
      <h1>Saved videos</h1>
      <p className="muted">Saved on this device only. Nothing is sent to a server.</p>
      <SavedList />
    </div>
  );
}
