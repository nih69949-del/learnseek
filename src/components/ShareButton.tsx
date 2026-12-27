"use client";

import { useState } from "react";
import { encodeList, MAX_SHARED } from "@/lib/share";

export default function ShareButton({ name, videos, label = "Share" }: { name: string; videos: { url: string; title: string }[]; label?: string }) {
  const [state, setState] = useState<"idle" | "copied" | "manual">("idle");
  const [link, setLink] = useState("");

  const share = async () => {
    const url = `${location.origin}/list#${encodeList(name, videos)}`;
    setLink(url);
    // Phones get their normal share menu; laptops copy the link.
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: name, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setState("copied");
      setTimeout(() => setState("idle"), 2500);
    } catch {
      setState("manual");
    }
  };

  return (
    <span className="share">
      <button type="button" className="ls-btn" onClick={share} title={videos.length > MAX_SHARED ? `Shares the newest ${MAX_SHARED}` : undefined}>
        {state === "copied" ? "Link copied" : label}
      </button>
      {state === "manual" && <input className="share-link" readOnly value={link} aria-label="Link to share" onFocus={(e) => e.target.select()} />}
      <span className="sr-only" aria-live="polite">{state === "copied" ? "Link copied" : ""}</span>
    </span>
  );
}
