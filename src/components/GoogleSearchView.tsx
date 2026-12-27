"use client";

import Script from "next/script";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoResult } from "@/lib/types";
import { detectPlatform, embedUrlFor, PLATFORM_LABEL, canonicalKey } from "@/lib/platforms";
import { addRecent, isSavedIn, rawSaved, toggleSaved } from "@/lib/local";
import { normalizeQuery } from "@/lib/query";
import { faviconFor } from "@/lib/favicon";
import {
  boostCount, buildQuery, LENGTH_OPTIONS, LEVEL_OPTIONS, NO_BOOSTS, STYLE_OPTIONS, WHERE_OPTIONS,
  type Boosts,
} from "@/lib/queryBoosts";
import SearchBox from "./SearchBox";
import Player from "./Player";

// Search runs through Google's free Programmable Search Element, in the visitor's
// own browser. There is no per-search cost or daily limit on our side, so the site
// can handle any number of people. The engine is set up (on Google's site) to
// search only video sites: YouTube, TikTok, Reddit, X, Instagram, Vimeo, Khan Academy.
// After Google draws the results, we add "Play here" and "Save" buttons to each one.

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

export default function GoogleSearchView() {
  const params = useSearchParams();
  const q = normalizeQuery(params.get("q") ?? "");
  const [boosts, setBoosts] = useState<Boosts>(NO_BOOSTS);
  // Already loaded if the visitor came here from another search.
  const [ready, setReady] = useState(() => typeof window !== "undefined" && Boolean(cse()));
  const [playing, setPlaying] = useState<VideoResult | null>(null);
  // Google's "Showing results for…" line includes our hidden filter words, so we hide it and show the fixed words only.
  const [corrected, setCorrected] = useState<string | null>(null);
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
    const spell = root.querySelector<HTMLElement>(".gs-spelling a, .gs-spelling");
    const fixed = spell ? cleanCorrection(spell.textContent ?? "") : null;
    setCorrected(fixed && fixed.toLowerCase() !== queryRef.current.toLowerCase() ? fixed : null);
    root.querySelectorAll<HTMLElement>(".gsc-webResult.gsc-result").forEach((result) => {
      if (result.dataset.ls) return;
      const link = result.querySelector<HTMLAnchorElement>("a.gs-title[href]");
      if (!link) return;
      result.dataset.ls = "1";
      const url = link.getAttribute("data-ctorig") || link.href;
      // Google adds the site name to titles ("... - YouTube"); the badge already shows it.
      for (const node of Array.from(link.childNodes).reverse()) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
        node.textContent = node.textContent.replace(/\s*[-|]\s*(YouTube|TikTok|Reddit|Vimeo|Instagram|Khan Academy|TED|X)\s*$/i, "").replace(/\s*:\s*r\/\w+\s*$/, "");
        break;
      }
      const title = (link.textContent ?? "").trim();
      const platform = detectPlatform(url);
      const img = result.querySelector<HTMLImageElement>("img.gs-image");
      const video: VideoResult = {
        id: canonicalKey(url), url, title, platform, creator: null,
        thumbnail: img?.src ?? null, durationSec: null, views: null, published: null, snippet: null,
        embedUrl: embedUrlFor(url), subscribers: null, relevance: 100, level: "intermediate",
        style: "other", examFocused: false, why: null,
      };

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
  const active = boostCount(boosts);

  return (
    <div className="search-page">
      <Script src={SCRIPT} strategy="afterInteractive" onReady={() => cse() && setReady(true)} />
      <SearchBox initial={q} size="small" />

      <div className="boosts" aria-label="Filters">
        <BoostRow label="Where">
          {WHERE_OPTIONS.map((o) => (
            <Chip key={o.value} on={boosts.where === o.value} onClick={() => set("where", o.value)}>{o.label}</Chip>
          ))}
        </BoostRow>
        <BoostRow label="Type">
          {LENGTH_OPTIONS.map((o) => (
            <Chip key={o.value} on={boosts.length === o.value} onClick={() => set("length", boosts.length === o.value ? "any" : o.value)}>{o.label}</Chip>
          ))}
          {LEVEL_OPTIONS.map((o) => (
            <Chip key={o.value} on={boosts.level === o.value} onClick={() => set("level", boosts.level === o.value ? "any" : o.value)}>{o.label}</Chip>
          ))}
          {STYLE_OPTIONS.map((o) => (
            <Chip key={o.value} on={boosts.style === o.value} onClick={() => set("style", boosts.style === o.value ? "any" : o.value)}>{o.label}</Chip>
          ))}
          <Chip on={boosts.exam} onClick={() => set("exam", !boosts.exam)}>Exam prep</Chip>
          {active > 0 && (
            <button type="button" className="btn-link" onClick={() => setBoosts(NO_BOOSTS)}>Clear</button>
          )}
        </BoostRow>
      </div>

      {!CSE_ID && !process.env.NEXT_PUBLIC_CSE_SCRIPT_URL && (
        <p className="notice notice-info">The search engine ID isn’t set yet, so results can’t load.</p>
      )}

      {corrected && q.length >= 2 && (
        <p className="ls-spelling">
          Showing results for <strong>{corrected}</strong>
        </p>
      )}

      <div id="ls-results" ref={resultsRef} className="google-results" />

      {playing && <Player video={playing} query={q} onClose={() => setPlaying(null)} />}
    </div>
  );
}

/** "soccer (shorts OR "in 60 seconds") site:tiktok.com" -> "soccer" */
function cleanCorrection(text: string): string | null {
  const t = text.replace(/^\s*(Showing results for|Did you mean:?)\s*/i, "").replace(/\([^)]*\)/g, " ").replace(/\bsite:\S+/g, " ").replace(/\s+/g, " ").trim();
  return t.length >= 2 ? t : null;
}

function BoostRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="boost-row">
      <span className="boost-label">{label}</span>
      <div className="chips">{children}</div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="chip" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}
