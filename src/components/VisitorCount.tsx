"use client";

import { useEffect, useState } from "react";

const ID_KEY = "learnseek:visitor";
const COUNTED_KEY = "learnseek:counted";

export default function VisitorCount() {
  const [count, setCount] = useState<number | null>(null);

  useEffect(() => {
    let id: string | null = null;
    let counted = false;
    try {
      id = localStorage.getItem(ID_KEY);
      if (!id) {
        id = crypto.randomUUID();
        localStorage.setItem(ID_KEY, id);
      }
      counted = localStorage.getItem(COUNTED_KEY) === "1";
    } catch {}
    const req = counted || !id
      ? fetch("/api/visitors")
      : fetch("/api/visitors", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
    req
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { count: number | null } | null) => {
        if (d?.count == null) return;
        setCount(d.count);
        if (!counted) {
          try {
            localStorage.setItem(COUNTED_KEY, "1");
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  if (count == null) return null;
  const label = `${count.toLocaleString()} ${count === 1 ? "person has" : "people have"} used LearnSeek`;
  return (
    <span className="visitors" title={label} aria-label={label} role="img">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="8" r="4" fill="currentColor" />
        <path d="M4 20.5c0-4.1 3.6-7 8-7s8 2.9 8 7" fill="currentColor" />
      </svg>
      <span>{formatShort(count)}</span>
    </span>
  );
}

function formatShort(n: number) {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1)}M`;
  if (n >= 10_000) return `${Math.round(n / 1000)}K`;
  return n.toLocaleString();
}
