import type { Metadata } from "next";
import GuideMaker from "@/components/GuideMaker";
import StudyTabs from "@/components/StudyTabs";

export const metadata: Metadata = {
  title: "Study guide maker",
  description: "Paste your notes and get a study guide with key terms, practice questions and flashcards. Free, no account.",
};

export default function StudyGuidePage() {
  return (
    <div className="guide">
      <h1>Study</h1>
      <StudyTabs on="guide" />
      <GuideMaker />
    </div>
  );
}
