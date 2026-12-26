"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { rawSaved, subscribeLocal, type SavedVideo } from "@/lib/local";
import type { VideoResult } from "@/lib/types";
import VideoCard from "./VideoCard";
import Player from "./Player";
import { searchHref } from "@/lib/query";

export default function SavedList() {
  const raw = useSyncExternalStore(subscribeLocal, rawSaved, () => "[]");
  const [playing, setPlaying] = useState<VideoResult | null>(null);
  let list: SavedVideo[] = [];
  try {
    list = JSON.parse(raw);
  } catch {}

  if (list.length === 0) {
    return (
      <div className="empty">
        <p>Nothing saved yet.</p>
        <p className="muted">Tap the bookmark on any video to keep it here.</p>
        <Link href="/" className="btn-ghost">Find videos</Link>
      </div>
    );
  }

  // Group by the search they came from, newest first.
  const groups = new Map<string, SavedVideo[]>();
  for (const v of list) groups.set(v.query, [...(groups.get(v.query) ?? []), v]);

  return (
    <>
      {[...groups.entries()].map(([query, videos]) => (
        <section key={query} className="saved-group">
          <h2>
            <Link href={searchHref(query)}>{query}</Link>
          </h2>
          <div className="grid">
            {videos.map((v) => {
              const video: VideoResult = {
                ...v, views: null, published: null, snippet: null, subscribers: null,
                relevance: 100, level: "intermediate", style: "other", examFocused: false,
              };
              return <VideoCard key={v.id} video={video} query={query} onPlay={setPlaying} hideTags />;
            })}
          </div>
        </section>
      ))}
      {playing && <Player video={playing} query={playing.title} onClose={() => setPlaying(null)} />}
    </>
  );
}
