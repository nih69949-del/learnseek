import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="prose">
      <h1>Privacy</h1>
      <p className="muted">Short version: no accounts, we don’t follow you around, and your saved videos and notes stay on your device.</p>

      <h2>What we don’t collect</h2>
      <ul>
        <li>No accounts or passwords. We only get your email or username if you add it to a suggestion.</li>
        <li>LearnSeek adds no ad trackers or analytics cookies of its own. Google’s search and the video players may set theirs.</li>
      </ul>

      <h2>Your searches</h2>
      <p>
        Search results come from Google’s Programmable Search, which runs in your browser. The words you search for
        go to Google, and Google’s privacy policy applies to them. Google may show ads with the results. LearnSeek
        itself doesn’t keep a list of your searches. Don’t type personal information into the search box.
      </p>
      <p>Our host, Vercel, keeps standard server logs (such as IP addresses) for a short time for security.</p>

      <h2>Saved videos, recent searches and study tools</h2>
      <p>
        These are stored only in your browser on this device. Clear them anytime from the Saved page or the Recent list,
        or by clearing your browser’s site data. Notes and study guides you make in Study never leave your device; only a topic you
        search for does.
      </p>
      <p>
        Your For you page works the same way. Your subjects and what you’ve watched are kept in this browser, and the picks are
        made there. If you’ve searched before, a few of those topics may be sent to LearnSeek to look up matching lessons; we don’t keep them.
        Videos on that page start playing by themselves without sound. To clear it, tap Change subjects, then Reset my feed.
      </p>
      <p>
        When you share saved videos, the list is written into the link itself, so we don’t store it. Anyone with the link
        can see that list.
      </p>

      <h2>Suggestions and visitor counts</h2>
      <p>
        If you send a suggestion, we save what you wrote and the email or username you chose to add, if any, so we can
        read it and reply. To count visitors, your browser keeps a random ID that isn’t linked to your name; we store
        only that ID and when it was last seen.
      </p>

      <h2>Videos from other sites</h2>
      <p>
        When you play a video here, it comes from that site’s own player (such as YouTube’s privacy-enhanced mode or
        TikTok’s embed), and that site’s privacy policy applies. LearnSeek doesn’t host or copy any videos. YouTube videos are covered by the{" "}
        <a href="https://www.youtube.com/t/terms">YouTube Terms of Service</a> and the{" "}
        <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.
      </p>

      <h2>Kids</h2>
      <p>Google’s SafeSearch is on. It isn’t meant for children under 13.</p>
    </article>
  );
}
