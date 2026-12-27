"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { normalizeQuery } from "@/lib/query";
import GoogleSearchView from "./GoogleSearchView";
import LibraryView from "./LibraryView";
import SearchBox from "./SearchBox";

// Two separate searches, never mixed: LearnSeek's own ad-free video library, and
// Google's search across every site. The library only appears once it has videos in it.
let known: boolean | null = null;

export default function SearchView() {
  const params = useSearchParams();
  const q = normalizeQuery(params.get("q") ?? "");
  const [library, setLibrary] = useState<boolean | null>(known);
  const [everywhere, setEverywhere] = useState(false);

  useEffect(() => {
    if (known !== null) return;
    let live = true;
    fetch("/api/library", { signal: AbortSignal.timeout(2500) })
      .then((r) => r.json())
      .then((d: { ready?: boolean }) => Boolean(d.ready))
      .catch(() => false)
      .then((ready) => {
        known = ready;
        if (live) setLibrary(ready);
      });
    return () => {
      live = false;
    };
  }, []);

  return (
    <div className="search-page">
      <SearchBox initial={q} size="small" />
      {library && (
        <div className="tabs" role="group" aria-label="Where to search">
          <button type="button" aria-pressed={!everywhere} onClick={() => setEverywhere(false)}>Lessons, no ads</button>
          <button type="button" aria-pressed={everywhere} onClick={() => setEverywhere(true)}>All sites</button>
        </div>
      )}
      {library === null && <p className="loading-text">Searching…</p>}
      {library && !everywhere && <LibraryView key={q} q={q} onEverywhere={() => setEverywhere(true)} />}
      {(library === false || (library && everywhere)) && <GoogleSearchView q={q} />}
    </div>
  );
}
