"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { pickNext, type FeedItem } from "@/lib/feed";
import { SUBJECTS, type FeedVideo } from "@/lib/feedVideos";
import { feedHints, feedPrefs, markSeen, nudgeFeed, resetFeed, setFeedSubjects } from "@/lib/local";
import type { VideoResult } from "@/lib/types";
import { videoFromLink } from "@/lib/video";
import { Chip } from "./GoogleSearchView";
import ShareButton from "./ShareButton";
import { SaveButton } from "./VideoCard";

const BATCH = 6;
const PLAYER = "https://www.youtube-nocookie.com";
const noop = () => () => {};

export default function ForYou({ videos }: { videos: FeedVideo[] }) {
  // The picks depend on this browser's saved data, so they start after the page loads.
  const ready = useSyncExternalStore(noop, () => true, () => false);
  if (!ready) return <div className="fyp"><p className="loading-text">Finding videos for you…</p></div>;
  return <Start videos={videos} />;
}

function Start({ videos }: { videos: FeedVideo[] }) {
  const [choosing, setChoosing] = useState(() => !feedPrefs().asked);
  const [round, setRound] = useState(0);
  if (choosing) {
    return <Subjects onDone={() => { setChoosing(false); setRound((r) => r + 1); }} />;
  }
  return <Feed key={round} videos={videos} onEdit={() => setChoosing(true)} onRestart={() => setRound((r) => r + 1)} />;
}

function Subjects({ onDone }: { onDone: () => void }) {
  const [on, setOn] = useState<string[]>(() => feedPrefs().subjects);
  const returning = feedPrefs().asked;
  const finish = (list: string[]) => { setFeedSubjects(list); onDone(); };
  return (
    <div className="fyp-pick">
      <h1>What are you learning?</h1>
      <p className="muted">Pick a few. Your feed also learns from what you search, save and watch.</p>
      <div className="fyp-chips">
        {SUBJECTS.map((s) => (
          <Chip key={s} on={on.includes(s)} onClick={() => setOn((l) => (l.includes(s) ? l.filter((x) => x !== s) : [...l, s]))}>{s}</Chip>
        ))}
      </div>
      <div className="fyp-pick-actions">
        <button type="button" className="btn-main" onClick={() => finish(on)}>{on.length ? "Show my videos" : "Show me everything"}</button>
        {returning && <button type="button" className="btn-link" onClick={() => { resetFeed(); finish([]); }}>Reset my feed</button>}
      </div>
      <p className="muted fyp-note">Your picks stay on this device.</p>
    </div>
  );
}

function Feed({ videos, onEdit, onRestart }: { videos: FeedVideo[]; onEdit: () => void; onRestart: () => void }) {
  const [pool, setPool] = useState<FeedItem[]>(videos);
  const [items, setItems] = useState<FeedItem[]>(() => pickNext(videos, feedPrefs(), feedHints(), [], BATCH));
  const [active, setActive] = useState(0);
  const [sound, setSound] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const autoplay = useMemo(() => {
    const save = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    return !save && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  }, []);

  // Once the lesson library is switched on, it adds short lessons on what you've been looking up.
  useEffect(() => {
    let live = true;
    const topics = [...new Set(feedHints().map((h) => h.text))].slice(0, 3);
    Promise.all(topics.map(async (q) => {
      const res = await fetch(`/api/library?${new URLSearchParams({ q, length: "short" })}`, { signal: AbortSignal.timeout(6000) });
      const d = (await res.json()) as { ready: boolean; results: VideoResult[] };
      return d.ready ? d.results.slice(0, 8).map((r): FeedItem => ({
        id: r.id.replace(/^yt:/, ""), subject: null, title: r.title, creator: r.creator ?? "YouTube", short: false, reason: `Because you looked up “${q}”`,
      })) : [];
    })).then((lists) => {
      const extra = lists.flat();
      if (live && extra.length) setPool((p) => [...p, ...extra.filter((e, i) => !p.some((x) => x.id === e.id) && extra.findIndex((x) => x.id === e.id) === i)]);
    }).catch(() => {});
    return () => { live = false; };
  }, []);

  // Which video is on screen. Getting near the end picks more, using what was just learned.
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const i = Number((e.target as HTMLElement).dataset.i);
        setActive(i);
        if (i >= items.length - 2) {
          const more = pickNext(pool, feedPrefs(), feedHints(), items, BATCH);
          if (more.length) setItems((l) => (l.length === items.length ? [...l, ...more] : l));
        }
      }
    }, { root, threshold: 0.6 });
    root.querySelectorAll("[data-i]").forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items, pool]);

  const go = useCallback((i: number) => {
    const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
    box.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input, textarea, select")) return;
      const step = e.key === "ArrowDown" || e.key === "j" ? 1 : e.key === "ArrowUp" || e.key === "k" ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      go(Math.max(0, active + step));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, go]);

  return (
    <div className="fyp">
      <h1 className="sr-only">Videos for you</h1>
      <div className="fyp-scroll" ref={box}>
        {items.map((v, i) => (
          <section key={v.id} data-i={i} className="fyp-slide" aria-label={v.title}>
            <Slide v={v} on={i === active} autoplay={autoplay} sound={sound} setSound={setSound} onEdit={onEdit}
              onNext={() => go(i + 1)} onPrev={i > 0 ? () => go(i - 1) : null} />
          </section>
        ))}
        <section className="fyp-slide fyp-end" data-i={items.length}>
          <p>That’s everything for now.</p>
          <p className="muted">Search a topic and your feed will pick it up.</p>
          <div className="fyp-pick-actions">
            <Link href="/" className="btn-main">Search a topic</Link>
            <button type="button" className="btn-ghost" onClick={onRestart}>Start again</button>
          </div>
        </section>
      </div>
    </div>
  );
}

type SlideProps = {
  v: FeedItem; on: boolean; autoplay: boolean; sound: boolean;
  setSound: (s: boolean) => void; onNext: () => void; onPrev: (() => void) | null; onEdit: () => void;
};

function Slide({ v, on, autoplay, sound, setSound, onNext, onPrev, onEdit }: SlideProps) {
  const frame = useRef<HTMLIFrameElement>(null);
  const [tapped, setTapped] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const url = v.short ? `https://www.youtube.com/shorts/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`;
  const video = useMemo(() => videoFromLink(url, v.title, { creator: v.creator }), [url, v.title, v.creator]);
  const play = on && (autoplay || tapped) && !blocked;

  const tell = (func: string) => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), PLAYER);

  // Watching counts for a subject, flicking past counts a little against it.
  useEffect(() => {
    if (!on) return;
    const start = Date.now();
    const seen = setTimeout(() => markSeen(v.id), 1500);
    return () => {
      clearTimeout(seen);
      const sec = (Date.now() - start) / 1000;
      if (sec >= 60) nudgeFeed(v.subject, v.creator, 1.5);
      else if (sec >= 15) nudgeFeed(v.subject, v.creator, 0.8);
      else if (sec > 1 && sec < 4) nudgeFeed(v.subject, v.creator, -0.3);
    };
  }, [on, v.id, v.subject, v.creator]);

  // The player tells us when it's ready, finished, or not allowed to play here.
  useEffect(() => {
    if (!play) return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== PLAYER || e.source !== frame.current?.contentWindow || typeof e.data !== "string") return;
      try {
        const d = JSON.parse(e.data) as { event?: string; info?: unknown };
        if (d.event === "onReady" && sound) tell("unMute");
        if (d.event === "onError") setBlocked(true);
        const state = d.event === "onStateChange" ? d.info : (d.info as { playerState?: number } | null)?.playerState;
        if (state === 0) {
          nudgeFeed(v.subject, v.creator, 1);
          onNext();
        }
      } catch {}
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  });

  const toggleSound = () => {
    tell(sound ? "mute" : "unMute");
    setSound(!sound);
  };

  return (
    <div className={`fyp-card${v.short ? " is-short" : ""}`}>
      <div className="fyp-frame">
        {play ? (
          <iframe
            ref={frame}
            src={`${PLAYER}/embed/${v.id}?autoplay=1&mute=${autoplay && !tapped ? 1 : 0}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`}
            title={v.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            onLoad={() => frame.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: v.id }), PLAYER)}
          />
        ) : blocked ? (
          <div className="fyp-blocked">
            <p>This one only plays on YouTube.</p>
            <a className="btn-ghost" href={url} target="_blank" rel="noopener noreferrer">Open on YouTube</a>
          </div>
        ) : (
          <button type="button" className="fyp-poster" onClick={() => setTapped(true)} aria-label={`Play ${v.title}`} tabIndex={on ? 0 : -1}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy" referrerPolicy="no-referrer" />
            <span aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" /></svg></span>
          </button>
        )}
      </div>

      <div className="fyp-info">
        {v.reason && <p className="fyp-why">{v.reason}</p>}
        <h2>{v.title}</h2>
        <p className="muted">{[v.creator, v.subject].filter(Boolean).join(" · ")}</p>
        <div className="fyp-actions">
          {autoplay && <button type="button" className="ls-btn" aria-pressed={sound} onClick={toggleSound}>{sound ? "Mute" : "Unmute"}</button>}
          <span onClickCapture={() => nudgeFeed(v.subject, v.creator, 1)}><SaveButton video={video} query={v.subject ?? v.title} label /></span>
          <ShareButton name={v.title} videos={[{ url, title: v.title }]} />
          <button type="button" className="ls-btn" onClick={() => { nudgeFeed(v.subject, v.creator, -2.5); onNext(); }}>Not for me</button>
        </div>
        <div className="fyp-nav">
          <button type="button" className="btn-ghost" disabled={!onPrev} onClick={() => onPrev?.()}>Back</button>
          <button type="button" className="btn-ghost btn-next" onClick={onNext}>Next</button>
          <button type="button" className="btn-link" onClick={onEdit}>Change subjects</button>
        </div>
      </div>
    </div>
  );
}
