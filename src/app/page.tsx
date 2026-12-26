import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import { searchHref } from "@/lib/query";
import RecentSearches from "@/components/RecentSearches";
import PlatformBadge from "@/components/PlatformIcon";
import type { Platform } from "@/lib/types";

const EXAMPLES = [
  "Krebs cycle animation",
  "why does the Calvin cycle need NADPH",
  "AP Bio cell signaling review",
  "integration by parts in 5 minutes",
  "how do action potentials work",
  "SN1 vs SN2 reactions",
];

const PLATFORMS: Platform[] = ["youtube", "tiktok", "reddit", "x", "instagram", "vimeo", "khan"];

export default function Home() {
  return (
    <div className="home">
      <section className="hero">
        <p className="eyebrow">Your newest favorite study tool</p>
        <h1>
          Find the video that finally makes it <span className="click">click</span>.
        </h1>
        <p className="lede">
          One search across the whole internet for videos that explain exactly what you’re learning, including
          the small creators that normal search misses.
        </p>
        <SearchBox autoFocus />
        <div className="examples" aria-label="Example searches">
          <span className="muted">Try:</span>
          {EXAMPLES.map((e) => (
            <Link key={e} href={searchHref(e)} className="chip">
              {e}
            </Link>
          ))}
        </div>
        <RecentSearches />
      </section>

      <section className="platform-row" aria-label="Sites searched">
        <span className="muted">Searches</span>
        {PLATFORMS.map((p) => (
          <PlatformBadge key={p} platform={p} />
        ))}
        <span className="muted">and the rest of the web</span>
      </section>

      <section className="how">
        <div>
          <h2>Ask it your way</h2>
          <p>Type a concept or a real question, even with typos. “why does glycolysis make ATP” works better than one keyword.</p>
        </div>
        <div>
          <h2>Everything in one place</h2>
          <p>Videos from YouTube, TikTok, Reddit, X and more, ranked by how well they teach your exact topic, not by views.</p>
        </div>
        <div>
          <h2>Filter to what you need</h2>
          <p>Short or detailed, beginner or advanced, animated, or exam prep. Save the good ones for later.</p>
        </div>
      </section>
    </div>
  );
}
