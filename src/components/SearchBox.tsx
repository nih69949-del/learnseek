"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LIMITS } from "@/lib/types";
import { normalizeQuery, searchHref } from "@/lib/query";


export default function SearchBox({ initial = "", size = "big", autoFocus = false }: { initial?: string; size?: "big" | "small"; autoFocus?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [lastInitial, setLastInitial] = useState(initial);
  // Keep the box in sync when the page's query changes (back button, new search).
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setValue(initial);
  }

  return (
    <form
      role="search"
      className={`searchbox searchbox-${size}`}
      onSubmit={(e) => {
        e.preventDefault();
        const q = normalizeQuery(value);
        if (q.length >= 2) router.push(searchHref(q));
      }}
    >
      <svg className="searchbox-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <path d="M15.5 15.5 21 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <input
        type="search"
        name="q"
        aria-label="What do you want to learn?"
        placeholder={size === "big" ? "What do you want to learn? e.g. why does the Krebs cycle make CO₂" : "Search any concept"}
        value={value}
        maxLength={LIMITS.queryLength}
        autoFocus={autoFocus}
        autoComplete="off"
        enterKeyHint="search"
        onChange={(e) => setValue(e.target.value)}
      />
      <button type="submit" disabled={normalizeQuery(value).length < 2}>
        Search
      </button>
    </form>
  );
}
