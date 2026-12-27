import type { Metadata } from "next";
import SuggestForm from "@/components/SuggestForm";

export const metadata: Metadata = { title: "Suggest" };

export default function SuggestPage() {
  return (
    <article className="guide">
      <h1>Suggest something</h1>
      <p className="muted">Have an idea, found a problem, or want a site added? Tell us. Every message gets read.</p>
      <SuggestForm />
    </article>
  );
}
