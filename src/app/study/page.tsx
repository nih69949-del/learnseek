import type { Metadata } from "next";
import StudyView from "@/components/StudyView";

export const metadata: Metadata = {
  title: "Study list: turn notes into videos",
  description: "Paste your notes or syllabus and get a checklist of topics, each with videos that explain it.",
};

export default function StudyPage() {
  return (
    <div className="guide">
      <h1>Study list</h1>
      <p className="muted">Paste your notes and get a list of topics to find videos for.</p>
      <StudyView />
    </div>
  );
}
