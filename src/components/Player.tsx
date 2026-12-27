"use client";

import { useEffect, useRef } from "react";
import type { VideoResult } from "@/lib/types";
import { PLATFORM_LABEL } from "@/lib/platforms";
import { SaveButton } from "./VideoCard";

export default function Player({ video, query, onClose }: { video: VideoResult; query: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) d.showModal();
    // Keep keyboard focus on our Close button, not inside the video, so Escape reaches us.
    closeRef.current?.focus();
    // Escape always closes, wherever focus ended up.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") dialogRef.current?.close();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const vertical = video.platform === "tiktok" || video.platform === "instagram" || /\/shorts\//.test(video.url);

  return (
    <dialog
      ref={dialogRef}
      className="player"
      aria-label={video.title}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
    >
      <div className={`player-inner${vertical ? " is-vertical" : ""}`}>
        <div className="player-frame">
          {video.embedUrl && (
            <iframe
              src={video.embedUrl}
              title={video.title}
              allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
              allowFullScreen
              referrerPolicy="strict-origin-when-cross-origin"
            />
          )}
        </div>
        <div className="player-bar">
          <div className="player-text">
            <strong>{video.title}</strong>
            {video.creator && <span>{video.creator}</span>}
          </div>
          <div className="player-actions">
            <SaveButton video={video} query={query} label />
            <a className="btn-ghost" href={video.url} target="_blank" rel="noopener noreferrer">
              Open on {PLATFORM_LABEL[video.platform]}
            </a>
            <button ref={closeRef} type="button" className="btn-ghost" onClick={() => dialogRef.current?.close()}>
              Close
            </button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
