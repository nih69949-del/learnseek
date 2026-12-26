"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Level, Platform, SearchResponse, Style, VideoResult } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { addRecent } from "@/lib/local";
import SearchBox from "./SearchBox";
import { normalizeQuery, searchHref } from "@/lib/query";
import VideoCard, { HIDDEN_GEM_SUBS } from "./VideoCard";
import Player from "./Player";

type Length = "any" | "short" | "medium" | "long";
type Sort = "best" | "shortest" | "views";
type Filters = {
  length: Length;
  level: Level | "any";
  styles: Style[];
  exam: boolean;
  gems: boolean;
  platforms: Platform[];
  sort: Sort;
};
const EMPTY: Filters = { length: "any", level: "any", styles: [], exam: false, gems: false, platforms: [], sort: "best" };

const LENGTHS: { value: Length; label: string; test: (s: number) => boolean }[] = [
  { value: "short", label: "Short (under 5 min)", test: (s) => s < 300 },
  { value: "medium", label: "5–20 min", test: (s) => s >= 300 && s <= 1200 },
  { value: "long", label: "Detailed (20+ min)", test: (s) => s > 1200 },
];
const STYLES: { value: Style; label: string }[] = [
  { value: "animation", label: "Animated" },
  { value: "whiteboard", label: "Whiteboard" },
  { value: "lecture", label: "Lecture" },
  { value: "demo", label: "Demo / lab" },
];

type Loaded = { key: string; data?: SearchResponse; error?: string };

export default function SearchView() {
  const params = useSearchParams();
  const q = normalizeQuery(params.get("q") ?? "");
  const key = q.toLowerCase();

  const [loaded, setLoaded] = useState<Loaded>({ key: "" });
  const [retry, setRetry] = useState(0);
  const [filters, setFilters] = useState<Filters>(EMPTY);
  const [playing, setPlaying] = useState<VideoResult | null>(null);
  const filtersRef = useRef<HTMLDetailsElement>(null);

  // Filters start open on wide screens and folded on phones.
  useEffect(() => {
    if (filtersRef.current && window.matchMedia("(min-width: 861px)").matches) filtersRef.current.open = true;
  }, [loaded.key]);

  useEffect(() => {
    if (key.length < 2) return;
    const ctrl = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(key)}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(body.error || "Something went wrong.");
        setLoaded({ key, data: body as SearchResponse });
        addRecent(q);
      })
      .catch((err: Error) => {
        if (err.name !== "AbortError") setLoaded({ key, error: err.message });
      });
    return () => ctrl.abort();
    // q only matters for the recent list; key decides the fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, retry]);

  const current = loaded.key === key ? loaded : null;
  const data = current?.data;
  const results = useMemo(() => (data ? applyFilters(data.results, filters) : []), [data, filters]);
  const counts = useMemo(() => countPlatforms(data?.results ?? []), [data]);
  const activeCount =
    (filters.length !== "any" ? 1 : 0) + (filters.level !== "any" ? 1 : 0) + filters.styles.length +
    (filters.exam ? 1 : 0) + (filters.gems ? 1 : 0) + filters.platforms.length;

  if (q.length < 2) {
    return (
      <div className="search-page">
        <SearchBox size="small" autoFocus />
        <p className="muted">Type a concept or question to find videos that explain it.</p>
      </div>
    );
  }

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setFilters((f) => ({ ...f, [k]: v }));
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="search-page">
      <SearchBox initial={q} size="small" />

      {!current && <LoadingState />}

      {current?.error && (
        <div className="notice notice-error" role="alert">
          <p>{current.error}</p>
          <button type="button" className="btn-ghost" onClick={() => setRetry((n) => n + 1)}>Try again</button>
        </div>
      )}

      {data && (
        <>
          <div className="results-head">
            <h1>
              Videos for <em>{data.correctedQuery ?? data.query}</em>
            </h1>
            {data.correctedQuery && (
              <p className="muted">
                Fixed a typo. You typed “{data.query}”.
              </p>
            )}
            {data.mode === "demo" && (
              <p className="notice notice-info">
                Sample results: search keys aren’t connected yet, so these cards link to searches on each site.
              </p>
            )}
          </div>

          <div className="layout">
            <aside className="filters" aria-label="Filters">
              <details ref={filtersRef} className="filters-details">
                <summary>
                  Filters{activeCount > 0 && <span className="count">{activeCount}</span>}
                </summary>

                <fieldset>
                  <legend>Length</legend>
                  <div className="chips">
                    {LENGTHS.map((l) => (
                      <button key={l.value} type="button" className="chip" aria-pressed={filters.length === l.value} onClick={() => set("length", filters.length === l.value ? "any" : l.value)}>
                        {l.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend>Level</legend>
                  <div className="chips">
                    {(["beginner", "intermediate", "advanced"] as Level[]).map((lv) => (
                      <button key={lv} type="button" className="chip" aria-pressed={filters.level === lv} onClick={() => set("level", filters.level === lv ? "any" : lv)}>
                        {lv[0].toUpperCase() + lv.slice(1)}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend>Style</legend>
                  <div className="chips">
                    {STYLES.map((s) => (
                      <button key={s.value} type="button" className="chip" aria-pressed={filters.styles.includes(s.value)} onClick={() => set("styles", toggle(filters.styles, s.value))}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <fieldset>
                  <legend>Focus</legend>
                  <div className="chips">
                    <button type="button" className="chip" aria-pressed={filters.exam} onClick={() => set("exam", !filters.exam)}>Exam prep</button>
                    <button type="button" className="chip" aria-pressed={filters.gems} onClick={() => set("gems", !filters.gems)} title="Smaller creators that normal search buries">
                      Hidden gems
                    </button>
                  </div>
                </fieldset>

                {counts.length > 1 && (
                  <fieldset>
                    <legend>Where</legend>
                    <div className="chips">
                      {counts.map(([p, n]) => (
                        <button key={p} type="button" className="chip" aria-pressed={filters.platforms.includes(p)} onClick={() => set("platforms", toggle(filters.platforms, p))}>
                          {PLATFORM_LABEL[p]} <span className="chip-n">{n}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                {activeCount > 0 && (
                  <button type="button" className="btn-link" onClick={() => setFilters((f) => ({ ...EMPTY, sort: f.sort }))}>
                    Clear filters
                  </button>
                )}
              </details>
            </aside>

            <section className="results" aria-live="polite">
              <div className="results-bar">
                <span className="muted">
                  {results.length} {results.length === 1 ? "video" : "videos"}
                  {data.sources.length > 0 && ` from ${data.sources.map((s) => PLATFORM_LABEL[s]).join(", ")}`}
                </span>
                <label className="sort">
                  Sort
                  <select value={filters.sort} onChange={(e) => set("sort", e.target.value as Sort)}>
                    <option value="best">Best match</option>
                    <option value="shortest">Shortest first</option>
                    <option value="views">Most viewed</option>
                  </select>
                </label>
              </div>

              {data.results.length === 0 ? (
                <div className="empty">
                  <p>No good videos found for this one.</p>
                  <p className="muted">Try fewer words, or the main term only, like “{data.topic}”.</p>
                  {data.topic.toLowerCase() !== key && (
                    <Link className="btn-ghost" href={searchHref(data.topic)}>Search “{data.topic}”</Link>
                  )}
                </div>
              ) : results.length === 0 ? (
                <div className="empty">
                  <p>No videos match these filters.</p>
                  <button type="button" className="btn-ghost" onClick={() => setFilters((f) => ({ ...EMPTY, sort: f.sort }))}>Clear filters</button>
                </div>
              ) : (
                <div className="grid">
                  {results.map((v) => (
                    <VideoCard key={v.id} video={v} query={data.query} onPlay={setPlaying} sample={data.mode === "demo"} />
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}

      {playing && <Player video={playing} query={q} onClose={() => setPlaying(null)} />}
    </div>
  );
}

function applyFilters(list: VideoResult[], f: Filters): VideoResult[] {
  const len = LENGTHS.find((l) => l.value === f.length);
  const out = list.filter((v) => {
    if (len && (v.durationSec == null || !len.test(v.durationSec))) return false;
    if (f.level !== "any" && v.level !== f.level) return false;
    if (f.styles.length && !f.styles.includes(v.style)) return false;
    if (f.exam && !v.examFocused) return false;
    if (f.gems && !(v.platform !== "youtube" || (v.subscribers != null && v.subscribers < HIDDEN_GEM_SUBS))) return false;
    if (f.platforms.length && !f.platforms.includes(v.platform)) return false;
    return true;
  });
  if (f.sort === "shortest") out.sort((a, b) => (a.durationSec ?? Infinity) - (b.durationSec ?? Infinity));
  if (f.sort === "views") out.sort((a, b) => (b.views ?? -1) - (a.views ?? -1));
  return out;
}

function countPlatforms(list: VideoResult[]): [Platform, number][] {
  const m = new Map<Platform, number>();
  for (const v of list) m.set(v.platform, (m.get(v.platform) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}

function LoadingState() {
  return (
    <div className="loading" role="status">
      <p className="loading-text">Searching YouTube, TikTok, Reddit, X and more…</p>
      <div className="grid">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="card skeleton" aria-hidden="true">
            <div className="card-thumb" />
            <div className="card-body">
              <div className="sk-line" />
              <div className="sk-line short" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
