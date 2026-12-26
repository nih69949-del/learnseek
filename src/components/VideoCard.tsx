"use client";

import { useState, useSyncExternalStore } from "react";
import type { VideoResult } from "@/lib/types";
import { PLATFORM_LABEL, formatCount, formatDuration } from "@/lib/platforms";
import { isSavedIn, rawSaved, subscribeLocal, toggleSaved } from "@/lib/local";
import PlatformBadge, { PLATFORM_COLOR } from "./PlatformIcon";

const STYLE_LABEL: Record<VideoResult["style"], string | null> = {
  animation: "Animated",
  whiteboard: "Whiteboard",
  lecture: "Lecture",
  demo: "Demo",
  talking: "Talk-through",
  other: null,
};

export const HIDDEN_GEM_SUBS = 100_000;

export function useIsSaved(id: string) {
  const raw = useSyncExternalStore(subscribeLocal, rawSaved, () => "[]");
  return isSavedIn(raw, id);
}

export function SaveButton({ video, query, label = false }: { video: VideoResult; query: string; label?: boolean }) {
  const saved = useIsSaved(video.id);
  return (
    <button
      type="button"
      className={`save-btn${saved ? " is-saved" : ""}${label ? " with-label" : ""}`}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save for later"}
      title={saved ? "Saved" : "Save for later"}
      onClick={(e) => {
        e.stopPropagation();
        toggleSaved(video, query);
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 3h12v18l-6-4.5L6 21z" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      {label && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
}

export default function VideoCard({ video, query, onPlay, sample, hideTags }: { video: VideoResult; query: string; onPlay: (v: VideoResult) => void; sample?: boolean; hideTags?: boolean }) {
  const duration = formatDuration(video.durationSec);
  const gem = video.subscribers != null && video.subscribers < HIDDEN_GEM_SUBS;
  const style = STYLE_LABEL[video.style];
  const opensHere = Boolean(video.embedUrl);
  const [thumbFailed, setThumbFailed] = useState(false);

  const meta = [
    video.creator,
    video.subscribers != null ? `${formatCount(video.subscribers)} subscribers` : null,
    video.views != null ? `${formatCount(video.views)} views` : null,
  ].filter(Boolean);

  return (
    <article className="card">
      <a
        className="card-thumb"
        href={video.url}
        target="_blank"
        rel="noopener noreferrer"
        onClick={(e) => {
          if (opensHere) {
            e.preventDefault();
            onPlay(video);
          }
        }}
        aria-label={`${opensHere ? "Play" : "Open"} ${video.title}`}
      >
        {video.thumbnail && !thumbFailed ? (
          // Thumbnails come from many sites, so a plain img is simplest.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={video.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setThumbFailed(true)} />
        ) : (
          <div className="thumb-placeholder" style={{ ["--tint" as string]: PLATFORM_COLOR[video.platform] }}>
            <span>{PLATFORM_LABEL[video.platform]}</span>
          </div>
        )}
        <span className="play-hint" aria-hidden="true">
          {opensHere ? (
            <svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          )}
        </span>
        {duration && <span className="duration">{duration}</span>}
      </a>

      <div className="card-body">
        <div className="card-top">
          <PlatformBadge platform={video.platform} />
          {sample && <span className="tag tag-sample">Sample</span>}
          {gem && <span className="tag tag-gem" title="Under 100K subscribers">Hidden gem</span>}
          <SaveButton video={video} query={query} />
        </div>
        <h3 className="card-title">
          <a
            href={video.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => {
              if (opensHere) {
                e.preventDefault();
                onPlay(video);
              }
            }}
          >
            {video.title}
          </a>
        </h3>
        {meta.length > 0 && <p className="card-meta">{meta.join(" · ")}</p>}
        {video.why && <p className="card-why">{video.why}</p>}
        {!hideTags && <div className="card-tags">
          <span className={`tag tag-level-${video.level}`}>{cap(video.level)}</span>
          {style && <span className="tag">{style}</span>}
          {video.examFocused && <span className="tag tag-exam">Exam prep</span>}
        </div>}
      </div>
    </article>
  );
}

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
