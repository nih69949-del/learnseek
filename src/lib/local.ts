"use client";

import type { Guide } from "./guide";
import type { VideoResult } from "./types";

// Everything personal stays in this browser: recent searches and saved videos.

const RECENT = "learnseek:recent";
const SAVED = "learnseek:saved";
const EVENT = "learnseek:local";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(EVENT));
  } catch {}
}

export function subscribeLocal(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Raw strings make stable snapshots for useSyncExternalStore. */
export function rawRecent(): string {
  try {
    return localStorage.getItem(RECENT) ?? "[]";
  } catch {
    return "[]";
  }
}
export function rawSaved(): string {
  try {
    return localStorage.getItem(SAVED) ?? "[]";
  } catch {
    return "[]";
  }
}

export function addRecent(q: string) {
  const list = read<string[]>(RECENT, []).filter((x) => x.toLowerCase() !== q.toLowerCase());
  write(RECENT, [q, ...list].slice(0, 8));
}
export function removeRecent(q: string) {
  write(RECENT, read<string[]>(RECENT, []).filter((x) => x !== q));
}
export function clearRecent() {
  write(RECENT, []);
}

export type SavedVideo = Pick<VideoResult, "id" | "url" | "title" | "platform" | "creator" | "thumbnail" | "durationSec" | "embedUrl"> & {
  savedAt: string;
  query: string;
};

export function isSavedIn(raw: string, id: string): boolean {
  try {
    return (JSON.parse(raw) as SavedVideo[]).some((v) => v.id === id);
  } catch {
    return false;
  }
}

export function toggleSaved(v: VideoResult, query: string) {
  const list = read<SavedVideo[]>(SAVED, []);
  if (list.some((s) => s.id === v.id)) {
    write(SAVED, list.filter((s) => s.id !== v.id));
  } else {
    const item: SavedVideo = {
      id: v.id, url: v.url, title: v.title, platform: v.platform, creator: v.creator,
      thumbnail: v.thumbnail, durationSec: v.durationSec, embedUrl: v.embedUrl,
      savedAt: new Date().toISOString(), query,
    };
    write(SAVED, [item, ...list].slice(0, 200));
  }
}

/** Adds a whole shared list at once, skipping ones already saved. */
export function saveAll(videos: VideoResult[], query: string) {
  const have = new Set(read<SavedVideo[]>(SAVED, []).map((s) => s.id));
  for (const v of [...videos].reverse()) if (!have.has(v.id)) toggleSaved(v, query);
}

// ---------- Study list ----------
const STUDY = "learnseek:study";
export type StudyTopic = { text: string; done: boolean };
export function rawStudy(): string {
  try {
    return localStorage.getItem(STUDY) ?? "[]";
  } catch {
    return "[]";
  }
}
export function setStudy(topics: StudyTopic[]) {
  write(STUDY, topics);
}

// ---------- Study guides ----------
const GUIDES = "learnseek:guides";
const MAX_GUIDES = 30;
export function rawGuides(): string {
  try {
    return localStorage.getItem(GUIDES) ?? "[]";
  } catch {
    return "[]";
  }
}
export function saveGuide(g: Guide) {
  const next = { ...g, updated: new Date().toISOString() };
  write(GUIDES, [next, ...read<Guide[]>(GUIDES, []).filter((x) => x.id !== g.id)].slice(0, MAX_GUIDES));
}
export function removeGuide(id: string) {
  write(GUIDES, read<Guide[]>(GUIDES, []).filter((x) => x.id !== id));
}
