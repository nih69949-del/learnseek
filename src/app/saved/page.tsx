import type { Metadata } from "next";
import SavedList from "@/components/SavedList";
import VisitorCount from "@/components/VisitorCount";

export const metadata: Metadata = { title: "Saved videos" };

export default function SavedPage() {
  return (
    <div className="saved-page">
      <div className="saved-head">
        <h1>Saved videos</h1>
        <VisitorCount checkIn={false} />
      </div>
      <p className="muted">Saved on this device only. Tap Share on a group to send those videos to a friend.</p>
      <SavedList />
    </div>
  );
}
