"use client";

import Script from "next/script";
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoResult } from "@/lib/types";
import { detectPlatform, PLATFORM_LABEL } from "@/lib/platforms";
import { videoFromLink } from "@/lib/video";
import { addRecent, isSavedIn, rawSaved, toggleSaved } from "@/lib/local";
import { faviconFor } from "@/lib/favicon";
import { buildQuery, directLinks, NO_BOOSTS, TYPE_OPTIONS, WHERE_OPTIONS, type Boosts } from "@/lib/queryBoosts";
import Player from "./Player";

// Search runs through Google's free Programmable Search Element, in the visitor's
// own browser. There is no per-search cost or daily limit on our side, so the site
// can handle any number of people. The engine is set up (on Google's site) to
// search only video sites: YouTube, TikTok, Reddit, X, Instagram, Vimeo, Khan Academy.
// Google's terms say results must be shown as Google sends them, so titles, text and links
// are left alone; we only add "Play" and "Save" buttons under each one.

// Public ID of the LearnSeek engine (not a secret). Can be swapped with NEXT_PUBLIC_GOOGLE_CSE_ID.
const CSE_ID = process.env.NEXT_PUBLIC_GOOGLE_CSE_ID || "26955754786234212";
const SCRIPT = process.env.NEXT_PUBLIC_CSE_SCRIPT_URL || `https://cse.google.com/cse.js?cx=${CSE_ID}`;
let mounts = 0;
let onInit: (() => void) | null = null;

type CseElement = { execute: (q: string) => void };
type CseWindow = Window & {
  __gcse?: Record<string, unknown>;
  google?: { search?: { cse?: { element?: {
    render: (opts: Record<string, unknown>) => void;
    getElement: (name: string) => CseElement | undefined;
  } } } };
};

function cse() {
  return (window as CseWindow).google?.search?.cse?.element;
}

export default function GoogleSearchView({ q }: { q: string }) {
  const [boosts, setBoosts] = useState<Boosts>(NO_BOOSTS);
  // Already loaded if the visitor came here from another search.
  const [ready, setReady] = useState(() => typeof window !== "undefined" && Boolean(cse()));
  const [playing, setPlaying] = useState<VideoResult | null>(null);
  // True when Google's search hasn't appeared after a while (blocked by an ad blocker or school network).
  const [blocked, setBlocked] = useState(false);
  const resultsRef = useRef<HTMLDivElement>(null);
  // Each visit to the page gets its own results area name, since Google can't redraw into a removed one.
  const [gname] = useState(() => `learnseek${++mounts}`);
  const queryRef = useRef(q);
  useEffect(() => {
    queryRef.current = q;
  }, [q]);

  // Adds our badge and buttons to each result Google drew.
  const decorate = useCallback(() => {
    const root = resultsRef.current;
    if (!root) return;
    const saved = rawSaved();
    root.querySelectorAll<HTMLElement>(".gsc-webResult.gsc-result").forEach((result) => {
      if (result.dataset.ls) return;
      const link = result.querySelector<HTMLAnchorElement>("a.gs-title[href]");
      if (!link) return;
      result.dataset.ls = "1";
      const url = link.getAttribute("data-ctorig") || link.href;
      const title = (link.textContent ?? "").trim();
      const platform = detectPlatform(url);
      const img = result.querySelector<HTMLImageElement>("img.gs-image");
      const video = videoFromLink(url, title);
      if (!video.thumbnail) video.thumbnail = img?.src ?? null;

      // Big thumbnail on top: add a placeholder when Google has none, and play in the page when we can.
      let thumbBox = result.querySelector<HTMLElement>(".gsc-table-cell-thumbnail .gs-image-box");
      if (!thumbBox) {
        const ph = document.createElement("div");
        ph.className = "ls-thumb-ph";
        ph.textContent = PLATFORM_LABEL[platform];
        result.querySelector(".gs-webResult")?.prepend(ph);
        thumbBox = ph;
      }
      const thumbImg = thumbBox.querySelector("img");
      if (thumbImg) {
        const swap = () => {
          thumbBox!.replaceChildren(Object.assign(document.createElement("span"), { textContent: PLATFORM_LABEL[platform] }));
          thumbBox!.classList.add("ls-thumb-ph");
          if (video.embedUrl) thumbBox!.append(Object.assign(document.createElement("span"), { className: "ls-play-icon" }));
        };
        if (thumbImg.complete && thumbImg.naturalWidth === 0) swap();
        else thumbImg.addEventListener("error", swap, { once: true });
      }
      if (video.embedUrl) {
        const icon = document.createElement("span");
        icon.className = "ls-play-icon";
        icon.setAttribute("aria-hidden", "true");
        thumbBox.append(icon);
        thumbBox.addEventListener("click", (e) => {
          e.preventDefault();
          e.stopPropagation();
          setPlaying(video);
        }, true);
        thumbBox.style.cursor = "pointer";
      }

      const bar = document.createElement("div");
      bar.className = "ls-actions";
      const badge = document.createElement("span");
      badge.className = `ls-badge ls-${platform}`;
      const icon = faviconFor(platform, url);
      if (icon) {
        const img = document.createElement("img");
        img.src = icon;
        img.alt = "";
        img.width = 16;
        img.height = 16;
        img.className = "ls-favicon";
        img.referrerPolicy = "no-referrer";
        img.addEventListener("error", () => img.remove(), { once: true });
        badge.append(img);
      }
      badge.append(document.createTextNode(PLATFORM_LABEL[platform]));
      bar.append(badge);

      if (video.embedUrl) {
        const play = document.createElement("button");
        play.type = "button";
        play.className = "ls-btn ls-play";
        play.textContent = "Play";
        play.addEventListener("click", () => setPlaying(video));
        bar.append(play);
      }
      const save = document.createElement("button");
      save.type = "button";
      save.className = "ls-btn";
      const paint = (on: boolean) => {
        save.textContent = on ? "Saved" : "Save";
        save.setAttribute("aria-pressed", String(on));
      };
      paint(isSavedIn(saved, video.id));
      save.addEventListener("click", () => {
        toggleSaved(video, queryRef.current);
        paint(isSavedIn(rawSaved(), video.id));
      });
      bar.append(save);
      result.append(bar);
    });
  }, []);

  // Google calls this once its script has loaded.
  useEffect(() => {
    const w = window as CseWindow;
    onInit = () => setReady(true);
    if (!w.__gcse) w.__gcse = { parsetags: "explicit", initializationCallback: () => onInit?.() };
    return () => {
      onInit = null;
    };
  }, []);

  useEffect(() => {
    if (ready) return;
    const t = setTimeout(() => setBlocked(true), 8000);
    return () => clearTimeout(t);
  }, [ready]);

  // Add our buttons whenever Google draws new results.
  useEffect(() => {
    const root = resultsRef.current;
    if (!root) return;
    const obs = new MutationObserver(() => decorate());
    obs.observe(root, { childList: true, subtree: true });
    return () => obs.disconnect();
  }, [decorate]);

  // Draw the results area once, then run the search whenever the words or filters change.
  useEffect(() => {
    const el = cse();
    if (!ready || !el || !resultsRef.current) return;
    if (!el.getElement(gname)) {
      el.render({
        div: resultsRef.current.id,
        tag: "searchresults-only",
        gname,
        attributes: { linkTarget: "_blank", safeSearch: "active", enableHistory: false, overlayResults: false, noResultsString: "No videos found. Try fewer words or turn off a filter." },
      });
    }
    if (q.length >= 2) {
      el.getElement(gname)?.execute(buildQuery(q, boosts));
      addRecent(q);
    }
  }, [ready, q, boosts, gname]);

  const set = <K extends keyof Boosts>(k: K, v: Boosts[K]) => setBoosts((b) => ({ ...b, [k]: v }));

  return (
    <>
      <Script src={SCRIPT} strategy="afterInteractive" onReady={() => cse() && setReady(true)} onError={() => setBlocked(true)} />

      <div className="boosts" aria-label="Filters">
        <BoostRow label="Where">
          {WHERE_OPTIONS.map((o) => (
            <Chip key={o.value} on={boosts.where === o.value} onClick={() => set("where", o.value)}>{o.label}</Chip>
          ))}
        </BoostRow>
        <BoostRow label="Type">
          {TYPE_OPTIONS.map((o) => (
            <Chip key={o.words} on={boosts.type === o.words} onClick={() => set("type", boosts.type === o.words ? "" : o.words)}>{o.label}</Chip>
          ))}
        </BoostRow>
      </div>

      {blocked && !ready && q.length >= 2 && (
        <div className="notice">
          <p>The search didn’t load. An ad blocker or a school network may be stopping it. Try turning the blocker off for this site, or search each site directly:</p>
          <p className="direct-links">
            {directLinks(q).map((l) => (
              <a key={l.label} href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
            ))}
          </p>
        </div>
      )}
      {!blocked && !ready && q.length >= 2 && <p className="loading-text">Searching…</p>}

      <div id="ls-results" ref={resultsRef} className="google-results" />

      {playing && <Player video={playing} query={q} onClose={() => setPlaying(null)} />}
    </>
  );
}

export function BoostRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="boost-row">
      <span className="boost-label">{label}</span>
      <div className="chips">{children}</div>
    </div>
  );
}

export function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
