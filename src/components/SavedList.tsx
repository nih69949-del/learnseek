"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { rawSaved, subscribeLocal, type SavedVideo } from "@/lib/local";
import type { VideoResult } from "@/lib/types";
import VideoCard from "./VideoCard";
import Player from "./Player";
import ShareButton from "./ShareButton";
import { searchHref } from "@/lib/query";

export default function SavedList() {
  const raw = useSyncExternalStore(subscribeLocal, rawSaved, () => "[]");
  const [playing, setPlaying] = useState<{ video: VideoResult; query: string } | null>(null);
  let list: SavedVideo[] = [];
  try {
    list = JSON.parse(raw);
  } catch {}

  if (list.length === 0) {
    return (
      <div className="empty">
        <p>Nothing saved yet.</p>
        <p className="muted">Click Save on any video to keep it here.</p>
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
          <div className="group-head">
            <h2>
              <Link href={searchHref(query)}>{query}</Link>
            </h2>
            <ShareButton name={query} videos={videos} />
          </div>
          <div className="grid">
            {videos.map((v) => {
              const video: VideoResult = { ...v, views: null, snippet: null, subscribers: null, level: null, style: null, exam: false };
              return <VideoCard key={v.id} video={video} query={query} onPlay={(p) => setPlaying({ video: p, query })} />;
            })}
          </div>
        </section>
      ))}
      {playing && <Player video={playing.video} query={playing.query} onClose={() => setPlaying(null)} />}
    </>
  );
}
