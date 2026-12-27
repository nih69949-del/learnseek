"use client";

import { useEffect, useState } from "react";

const ID_KEY = "learnseek:visitor";
const PING_MS = 50_000;

type Counts = { total: number; active: number };

function visitorId(): string | null {
  try {
    let id = localStorage.getItem(ID_KEY);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(ID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

// Robots and automated browsers (link previews, deploy screenshots, crawlers) aren't people.
function isRobot() {
  return navigator.webdriver || /bot|crawl|spider|preview|headless|lighthouse|vercel|slurp|facebookexternalhit|embedly/i.test(navigator.userAgent);
}

export default function VisitorCount({ show = true, checkIn = true }: { show?: boolean; checkIn?: boolean }) {
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    const robot = isRobot();
    const id = robot || !checkIn ? null : visitorId();
    let timer: ReturnType<typeof setInterval> | undefined;

    const check = () => {
      // Only a tab someone is looking at checks in; background tabs just stay quiet.
      const active = id && document.visibilityState === "visible";
      if (!active && !show) return; // nothing to report and nothing to draw
      const req = active
        ? fetch("/api/visitors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) })
        : fetch("/api/visitors");
      req
        .then((r) => (r.ok ? r.json() : null))
        .then((d: Counts | null) => {
          if (d && d.total != null) setCounts({ total: d.total, active: Math.max(d.active, active ? 1 : 0) });
        })
        .catch(() => {});
    };

    const start = () => {
      check();
      clearInterval(timer);
      timer = setInterval(() => document.visibilityState === "visible" && check(), PING_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") start();
      else clearInterval(timer);
    };

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [checkIn, show]);

  if (!show || !counts) return null;
  const totalLabel = `${counts.total.toLocaleString()} ${counts.total === 1 ? "person has" : "people have"} used LearnSeek`;
  const activeLabel = `${counts.active.toLocaleString()} on LearnSeek right now`;
  return (
    <span className="visitors">
      <span className="visitor-stat" title={activeLabel} aria-label={activeLabel} role="img">
        <span className="live-dot" aria-hidden="true" />
        <span>{short(counts.active)}</span>
      </span>
      <span className="visitor-stat" title={totalLabel} aria-label={totalLabel} role="img">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="8" r="4" fill="currentColor" />
          <path d="M4 20.5c0-4.1 3.6-7 8-7s8 2.9 8 7" fill="currentColor" />
        </svg>
        <span>{short(counts.total)}</span>
      </span>
    </span>
  );
}

function short(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  return n.toLocaleString();
}
