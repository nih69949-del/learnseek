import type { Metadata } from "next";
import Link from "next/link";
import { searchHref } from "@/lib/query";

export const metadata: Metadata = { title: "How to use" };

const STEPS = [
  {
    title: "Type what you want to learn",
    body: "Use a topic or a full question, like “Krebs cycle” or “why do plants need light”. Typos are fine; LearnSeek fixes them.",
  },
  {
    title: "Pick where to look (optional)",
    body: "Results come from YouTube, TikTok, Reddit, X, Instagram, Vimeo and Khan Academy at once. Tap a site under Where to see only that one.",
  },
  {
    title: "Narrow it down (optional)",
    body: "Under Type, tap Quick, Detailed, Beginner, Animated, Exam prep and so on to look for that kind of video. Tap it again to turn it off.",
  },
  {
    title: "Watch",
    body: "Click a thumbnail or Play to watch YouTube and TikTok videos right on LearnSeek. Click a title to open the video on its own site.",
  },
  {
    title: "Save the good ones",
    body: "Click Save on any video. Find them later under Saved at the top. They stay on your device. Click Share to send a group of them to a friend as a link.",
  },
  {
    title: "Scroll your For you page",
    body: "Open For you at the top, pick your subjects and scroll. It learns from what you search, save and watch. Tap Not for me to see less of something.",
  },
  {
    title: "Turn your notes into a list",
    body: "Open Study at the top and paste your notes or study guide. LearnSeek pulls out the topics so you can find a video for each one and check them off.",
  },
  {
    title: "Make a study guide",
    body: "In Study, pick Study guide and paste your notes. You get key terms, main points, practice questions and flashcards. Change anything you want, then print it.",
  },
];

const TIPS = [
  "Ask the exact thing you’re stuck on. “How does ATP synthase make ATP” finds better videos than “ATP”.",
  "Add your class or test, like “AP Bio” or “IB Chemistry”, to get videos made for it.",
  "Not finding it? Use fewer words, or try the Reddit filter to see what other students recommend.",
  "Use the moon button next to the logo to switch to dark mode.",
];

export default function HowToUsePage() {
  return (
    <article className="guide">
      <h1>How to use LearnSeek</h1>
      <p className="muted">Find a video that explains what you’re learning, in under a minute.</p>

      <ol className="guide-steps">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <span className="guide-num" aria-hidden="true">{i + 1}</span>
            <div>
              <h2>{s.title}</h2>
              <p>{s.body}</p>
            </div>
          </li>
        ))}
      </ol>

      <h2 className="guide-tips-title">Tips</h2>
      <ul className="guide-tips">
        {TIPS.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <p className="guide-try">
        <Link href={searchHref("photosynthesis")} className="btn-primary">Try a search</Link>
      </p>
      <p className="muted">
        Something missing or confusing? <Link href="/suggest">Send a suggestion</Link>.
      </p>
    </article>
  );
}
