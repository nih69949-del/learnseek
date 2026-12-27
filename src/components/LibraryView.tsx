"use client";

import { useEffect, useState } from "react";
import { addRecent } from "@/lib/local";
import type { VideoResult } from "@/lib/types";
import { BoostRow, Chip } from "./GoogleSearchView";
import Player from "./Player";
import VideoCard from "./VideoCard";

const PAGE = 24;
const LENGTHS = [["short", "Under 5 min"], ["medium", "5 to 20 min"], ["long", "Over 20 min"]] as const;
const LEVELS = [["beginner", "Beginner"], ["intermediate", "Intermediate"], ["advanced", "Advanced"]] as const;
const STYLES = [["animation", "Animated"], ["whiteboard", "Whiteboard"], ["lecture", "Lecture"], ["demo", "Demo / lab"]] as const;

type Filters = { length: string; level: string; style: string; exam: string; gems: string; sort: string };
const NONE: Filters = { length: "", level: "", style: "", exam: "", gems: "", sort: "" };
type Loaded = { key: string; results: VideoResult[]; more: boolean; failed: boolean };

async function load(q: string, f: Filters, offset: number): Promise<VideoResult[]> {
  const p = new URLSearchParams({ q });
  for (const [k, v] of Object.entries(f)) if (v) p.set(k, v);
  if (offset) p.set("offset", String(offset));
  const res = await fetch(`/api/library?${p}`, { signal: AbortSignal.timeout(8000) });
  const d = (await res.json()) as { ready: boolean; results: VideoResult[] };
  if (!d.ready) throw new Error("library unavailable");
  return d.results;
}

export default function LibraryView({ q, onEverywhere }: { q: string; onEverywhere: () => void }) {
  const [filters, setFilters] = useState<Filters>(NONE);
  const [data, setData] = useState<Loaded | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [playing, setPlaying] = useState<VideoResult | null>(null);
  const key = JSON.stringify(filters);

  useEffect(() => {
    if (q.length < 2) return;
    let live = true;
    addRecent(q);
    load(q, JSON.parse(key) as Filters, 0)
      .then((results) => live && setData({ key, results, more: results.length === PAGE, failed: false }))
      .catch(() => live && setData({ key, results: [], more: false, failed: true }));
    return () => {
      live = false;
    };
  }, [q, key]);

  if (q.length < 2) return null;
  const toggle = (k: keyof Filters, v: string) => setFilters((f) => ({ ...f, [k]: f[k] === v ? "" : v }));
  const filtered = Object.entries(filters).some(([k, v]) => k !== "sort" && v);
  const current = data?.key === key ? data : null;

  const showMore = async () => {
    if (!current) return;
    setLoadingMore(true);
    try {
      const next = await load(q, filters, current.results.length);
      setData((d) => (d?.key === key ? { ...d, results: [...d.results, ...next], more: next.length === PAGE } : d));
    } catch {
      setData((d) => (d ? { ...d, more: false } : d));
    }
    setLoadingMore(false);
  };

  return (
    <>
      <div className="boosts" aria-label="Filters">
        <BoostRow label="Length">
          {LENGTHS.map(([v, l]) => <Chip key={v} on={filters.length === v} onClick={() => toggle("length", v)}>{l}</Chip>)}
        </BoostRow>
        <BoostRow label="Level">
          {LEVELS.map(([v, l]) => <Chip key={v} on={filters.level === v} onClick={() => toggle("level", v)}>{l}</Chip>)}
        </BoostRow>
        <BoostRow label="Type">
          {STYLES.map(([v, l]) => <Chip key={v} on={filters.style === v} onClick={() => toggle("style", v)}>{l}</Chip>)}
          <Chip on={filters.exam === "1"} onClick={() => toggle("exam", "1")}>Exam prep</Chip>
          <Chip on={filters.gems === "1"} onClick={() => toggle("gems", "1")}>Hidden gems</Chip>
          {filtered && <button type="button" className="btn-link" onClick={() => setFilters({ ...NONE, sort: filters.sort })}>Clear</button>}
        </BoostRow>
      </div>

      {!current && <p className="loading-text">Searching…</p>}
      {current && current.results.length === 0 && (
        <div className="empty">
          <p>{current.failed ? "The lesson library didn’t load." : filtered ? "Nothing matches those filters." : "No lessons on that yet."}</p>
          <p className="muted">Try all sites instead, which also fixes typos.</p>
          <button type="button" className="btn-ghost" onClick={onEverywhere}>Search all sites</button>
        </div>
      )}
      {current && current.results.length > 0 && (
        <>
          <div className="results-bar">
            <label className="sort">
              Sort
              <select value={filters.sort} onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value }))}>
                <option value="">Best match</option>
                <option value="shortest">Shortest</option>
                <option value="views">Most viewed</option>
              </select>
            </label>
          </div>
          <div className="grid">
            {current.results.map((v) => <VideoCard key={v.id} video={v} query={q} onPlay={setPlaying} />)}
          </div>
          <div className="more">
            {current.more && (
              <button type="button" className="btn-ghost" disabled={loadingMore} onClick={showMore}>{loadingMore ? "Loading…" : "Show more"}</button>
            )}
            <button type="button" className="btn-link" onClick={onEverywhere}>Search all sites for this</button>
          </div>
        </>
      )}
      {playing && <Player video={playing} query={q} onClose={() => setPlaying(null)} />}
    </>
  );
}
