"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { clearRecent, rawRecent, removeRecent, subscribeLocal } from "@/lib/local";
import { searchHref } from "@/lib/query";

export default function RecentSearches() {
  const raw = useSyncExternalStore(subscribeLocal, rawRecent, () => "[]");
  let list: string[] = [];
  try {
    list = JSON.parse(raw);
  } catch {}
  if (list.length === 0) return null;

  return (
    <div className="recent" aria-label="Your recent searches">
      <span className="muted">Recent:</span>
      {list.map((q) => (
        <span key={q} className="chip chip-removable">
          <Link href={searchHref(q)}>{q}</Link>
          <button type="button" aria-label={`Remove ${q}`} onClick={() => removeRecent(q)}>×</button>
        </span>
      ))}
      <button type="button" className="btn-link" onClick={clearRecent}>Clear</button>
    </div>
  );
}
