"use client";

import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { saveAll } from "@/lib/local";
import { decodeList } from "@/lib/share";
import type { VideoResult } from "@/lib/types";
import Player from "./Player";
import VideoCard from "./VideoCard";

const onHash = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export default function SharedListView() {
  const code = useSyncExternalStore(onHash, () => location.hash.slice(1), () => null);
  const list = useMemo(() => (code ? decodeList(code) : null), [code]);
  const [playing, setPlaying] = useState<VideoResult | null>(null);
  const [saved, setSaved] = useState(false);

  if (code === null) return null;
  if (!list) {
    return (
      <div className="empty">
        <p>This link doesn’t have any videos in it.</p>
        <p className="muted">Part of the link may be missing. Ask for it again, or search for your own.</p>
        <Link href="/" className="btn-ghost">Find videos</Link>
      </div>
    );
  }
  return (
    <>
      <div className="saved-head">
        <h1>{list.name}</h1>
        <button type="button" className="btn-primary" disabled={saved} onClick={() => { saveAll(list.videos, list.name); setSaved(true); }}>
          {saved ? "Saved" : "Save all"}
        </button>
      </div>
      <p className="muted">{list.videos.length} {list.videos.length === 1 ? "video" : "videos"} someone shared with you.</p>
      <div className="grid">
        {list.videos.map((v) => <VideoCard key={v.id} video={v} query={list.name} onPlay={setPlaying} />)}
      </div>
      {playing && <Player video={playing} query={list.name} onClose={() => setPlaying(null)} />}
    </>
  );
}
