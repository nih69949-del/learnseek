import Link from "next/link";
import SearchBox from "@/components/SearchBox";
import RecentSearches from "@/components/RecentSearches";
import { searchHref } from "@/lib/query";

const EXAMPLES = [
  "Krebs cycle",
  "how do action potentials work",
  "integration by parts",
  "SN1 vs SN2 reactions",
  "AP Bio cell signaling",
];

export default function Home() {
  return (
    <div className="home">
      <section className="hero">
        <h1>Find a video that explains it</h1>
        <p className="lede">Searches YouTube, TikTok, Reddit, X, Instagram, Vimeo and Khan Academy at once.</p>
        <SearchBox autoFocus />
        <div className="examples" aria-label="Example searches">
          <span className="muted">Try</span>
          {EXAMPLES.map((e) => (
            <Link key={e} href={searchHref(e)} className="chip">
              {e}
            </Link>
          ))}
        </div>
        <RecentSearches />
      </section>
    </div>
  );
}
