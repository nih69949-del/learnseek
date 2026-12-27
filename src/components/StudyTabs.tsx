import Link from "next/link";

export default function StudyTabs({ on }: { on: "list" | "guide" }) {
  return (
    <nav className="tabs" aria-label="Study tools">
      <Link href="/study" aria-current={on === "list" ? "page" : undefined}>Topic checklist</Link>
      <Link href="/study/guide" aria-current={on === "guide" ? "page" : undefined}>Study guide</Link>
    </nav>
  );
}
