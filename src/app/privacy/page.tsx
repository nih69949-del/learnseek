import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="prose">
      <h1>Privacy</h1>
      <p className="muted">Short version: no accounts, no tracking, and your saved videos never leave your device.</p>

      <h2>What we don’t collect</h2>
      <ul>
        <li>No accounts, names, emails, or passwords.</li>
        <li>No ad trackers or analytics cookies.</li>
      </ul>

      <h2>Your searches</h2>
      <p>
        To find videos, the words you search for are sent to our search partners: Google (through Serper), YouTube,
        and Anthropic, which helps fix typos and rank results. They aren’t linked to you by name. Don’t type personal
        information into the search box.
      </p>
      <p>
        Results for a search are cached for about a day so the next person who searches the same thing gets them
        instantly. Our host, Vercel, keeps standard server logs (such as IP addresses) for a short time for security.
      </p>

      <h2>Saved videos and recent searches</h2>
      <p>
        These are stored only in your browser on this device. Clear them anytime from the Saved page or the Recent list,
        or by clearing your browser’s site data.
      </p>

      <h2>Videos from other sites</h2>
      <p>
        When you play a video here, it comes from that site’s own player (such as YouTube’s privacy-enhanced mode or
        TikTok’s embed), and that site’s privacy policy applies. LearnSeek doesn’t host or copy any videos.
      </p>

      <h2>Kids</h2>
      <p>LearnSeek uses safe search on every source. It isn’t meant for children under 13.</p>
    </article>
  );
}
