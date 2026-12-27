"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { rawStudy, setStudy, subscribeLocal, type StudyTopic } from "@/lib/local";
import { searchHref } from "@/lib/query";
import { extractTopics, MAX_TOPICS } from "@/lib/topics";

const SAMPLE = `Unit 3: Cell Energy
1. Photosynthesis
2. Light reactions vs Calvin cycle
3. Cellular respiration: how cells turn glucose into ATP
4. Krebs cycle
How does ATP synthase work?`;

export default function StudyView() {
  const raw = useSyncExternalStore(subscribeLocal, rawStudy, () => "[]");
  const [notes, setNotes] = useState("");
  const [extra, setExtra] = useState("");
  const [none, setNone] = useState(false);
  let topics: StudyTopic[] = [];
  try {
    topics = JSON.parse(raw);
  } catch {}

  const add = (texts: string[]) => {
    const have = new Set(topics.map((t) => t.text.toLowerCase()));
    const fresh = texts.filter((t) => !have.has(t.toLowerCase())).map((text) => ({ text, done: false }));
    setStudy([...topics, ...fresh].slice(0, 100));
  };
  const change = (i: number, next: Partial<StudyTopic>) => setStudy(topics.map((t, j) => (j === i ? { ...t, ...next } : t)));
  const done = topics.filter((t) => t.done).length;

  return (
    <>
      <form
        className="suggest-form"
        onSubmit={(e) => {
          e.preventDefault();
          const found = extractTopics(notes);
          setNone(found.length === 0);
          if (found.length) {
            add(found);
            setNotes("");
          }
        }}
      >
        <label className="field">
          Your notes, study guide or syllabus
          <textarea rows={8} value={notes} maxLength={20000} placeholder={SAMPLE} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <div className="study-buttons">
          <button type="submit" className="btn-primary" disabled={notes.trim().length < 3}>Make my list</button>
          {!notes && topics.length === 0 && <button type="button" className="btn-link" onClick={() => setNotes(SAMPLE)}>Try an example</button>}
        </div>
        {none && <p className="form-error">No topics found. Put each topic on its own line, then try again.</p>}
      </form>

      {topics.length > 0 && (
        <section className="study-list">
          <div className="group-head">
            <h2>{done} of {topics.length} done</h2>
            <button type="button" className="btn-link" onClick={() => setStudy([])}>Clear list</button>
          </div>
          <ul>
            {topics.map((t, i) => (
              <li key={`${i}-${t.text}`} className={t.done ? "is-done" : undefined}>
                <label>
                  <input type="checkbox" checked={t.done} onChange={() => change(i, { done: !t.done })} />
                  <span>{t.text}</span>
                </label>
                <Link href={searchHref(t.text.slice(0, 150))} className="ls-btn">Find videos</Link>
                <button type="button" className="study-x" aria-label={`Remove ${t.text}`} onClick={() => setStudy(topics.filter((_, j) => j !== i))}>×</button>
              </li>
            ))}
          </ul>
          <form
            className="study-add"
            onSubmit={(e) => {
              e.preventDefault();
              const t = extra.replace(/\s+/g, " ").trim();
              if (t.length >= 2) add([t]);
              setExtra("");
            }}
          >
            <input value={extra} maxLength={150} placeholder="Add a topic" aria-label="Add a topic" onChange={(e) => setExtra(e.target.value)} />
            <button type="submit" className="btn-ghost" disabled={extra.trim().length < 2}>Add</button>
          </form>
        </section>
      )}
      <p className="muted study-note">Up to {MAX_TOPICS} topics at a time. Your notes and list stay on this device. Only the topic you search for is sent.</p>
    </>
  );
}
