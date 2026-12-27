"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { buildGuide, cardsFor, guideText, MAX_NOTES, type Guide, type Section } from "@/lib/guide";
import { rawGuides, removeGuide, saveGuide, subscribeLocal } from "@/lib/local";
import { searchHref } from "@/lib/query";
import Flashcards from "./Flashcards";

const SAMPLE = `Unit 3: Cell Energy
Photosynthesis: how plants use light to make glucose
Cellular respiration is the process cells use to turn glucose into ATP.
ATP - the molecule cells use for energy
Mitochondria are where most ATP gets made.
Photosynthesis happens in the chloroplast.
One glucose makes about 30 ATP.
Krebs cycle
Why do plant cells need mitochondria too?`;

export default function GuideMaker() {
  const raw = useSyncExternalStore(subscribeLocal, rawGuides, () => "[]");
  const [openId, setOpenId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [none, setNone] = useState(false);
  let guides: Guide[] = [];
  try {
    guides = JSON.parse(raw);
  } catch {}
  const open = guides.find((g) => g.id === openId);

  if (open) return <GuideEditor key={open.id} guide={open} onBack={() => setOpenId(null)} />;

  return (
    <>
      <p className="muted">Paste your notes and get a study guide with key terms, practice questions and flashcards.</p>
      <form
        className="suggest-form"
        onSubmit={(e) => {
          e.preventDefault();
          const g = buildGuide(notes, title);
          setNone(!g);
          if (!g) return;
          const id = crypto.randomUUID();
          saveGuide({ ...g, id, updated: "" });
          setNotes("");
          setTitle("");
          setOpenId(id);
          window.scrollTo(0, 0);
        }}
      >
        <label className="field">
          <span>Title <span className="muted">(optional)</span></span>
          <input value={title} maxLength={80} placeholder="Bio Unit 3 test" onChange={(e) => setTitle(e.target.value)} />
        </label>
        <label className="field">
          Your notes
          <textarea rows={9} value={notes} maxLength={MAX_NOTES} placeholder={SAMPLE} onChange={(e) => setNotes(e.target.value)} />
        </label>
        <div className="study-buttons">
          <button type="submit" className="btn-primary" disabled={notes.trim().length < 3}>Make my study guide</button>
          {!notes && <button type="button" className="btn-link" onClick={() => setNotes(SAMPLE)}>Try an example</button>}
        </div>
        {none && <p className="form-error">Couldn’t find anything to study in that. Paste a few lines of notes and try again.</p>}
      </form>

      {guides.length > 0 && (
        <section>
          <div className="group-head"><h2>Your study guides</h2></div>
          <ul className="sg-guides">
            {guides.map((g) => (
              <li key={g.id}>
                <button type="button" className="btn-link" onClick={() => { setOpenId(g.id); window.scrollTo(0, 0); }}>{g.title || "Untitled"}</button>
                <DeleteButton onDelete={() => removeGuide(g.id)} name={g.title} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="muted study-note">
        Works best when each idea is on its own line, like “Osmosis: water moving through a membrane”. It uses only what’s in your notes, so check them first. Guides stay on this device.
      </p>
    </>
  );
}

function DeleteButton({ onDelete, name }: { onDelete: () => void; name: string }) {
  const [sure, setSure] = useState(false);
  return sure ? (
    <span className="sg-tools">
      <button type="button" className="ls-btn" onClick={onDelete}>Delete</button>
      <button type="button" className="ls-btn" onClick={() => setSure(false)}>Keep</button>
    </span>
  ) : (
    <button type="button" className="study-x" aria-label={`Delete ${name}`} onClick={() => setSure(true)}>×</button>
  );
}

/** A text box that looks like plain text and grows to fit. */
function Edit({ value, onChange, label, placeholder, className = "", autoFocus }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string; className?: string; autoFocus?: boolean }) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const fit = () => {
      const el = ref.current;
      if (!el) return;
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight + 2}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [value]);
  return (
    <textarea
      ref={ref} rows={1} className={`sg-edit ${className}`} value={value} aria-label={label} placeholder={placeholder} autoFocus={autoFocus}
      onChange={(e) => onChange(e.target.value.replace(/\n/g, " "))}
    />
  );
}

function GuideEditor({ guide, onBack }: { guide: Guide; onBack: () => void }) {
  const [practice, setPractice] = useState(false);
  const [copied, setCopied] = useState(false);
  const [answers, setAnswers] = useState(true);
  const cards = cardsFor(guide);
  const save = (patch: Partial<Guide>) => saveGuide({ ...guide, ...patch });
  const section = (i: number, patch: Partial<Section>) => save({ sections: guide.sections.map((s, j) => (j === i ? { ...s, ...patch } : s)) });
  const swap = <T,>(list: T[], i: number, item: T) => list.map((x, j) => (j === i ? item : x));
  const drop = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);

  const print = (withAnswers: boolean) => {
    flushSync(() => setAnswers(withAnswers));
    window.print();
  };

  if (practice) return <Flashcards cards={cards} onDone={() => setPractice(false)} />;

  return (
    <div className="sg-root">
      <div className="sg-bar">
        <button type="button" className="btn-ghost" onClick={onBack}>All guides</button>
        <button type="button" className="btn-primary" disabled={cards.length === 0} onClick={() => setPractice(true)}>Flashcards ({cards.length})</button>
        <button type="button" className="btn-ghost" onClick={() => print(true)}>Print</button>
        {guide.questions.length > 0 && <button type="button" className="btn-ghost" onClick={() => print(false)}>Print as a quiz</button>}
        <button
          type="button" className="btn-ghost"
          onClick={() => navigator.clipboard.writeText(guideText(guide)).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {})}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <Edit className="sg-title" value={guide.title} label="Title" placeholder="Title" onChange={(title) => save({ title })} />
      <p className="muted">Tap any text to change it. It saves by itself.</p>

      {guide.sections.map((s, i) => (
        <section key={i} className="sg-section">
          {(s.name || guide.sections.length > 1) && <Edit className="sg-head" value={s.name} label="Section name" placeholder="Section name" onChange={(name) => section(i, { name })} />}
          <p className="sg-label">Key terms</p>
          {s.terms.map((t, j) => (
            <div key={j} className="sg-row">
              <Edit className="sg-term" value={t.term} label="Term" placeholder="Term" onChange={(term) => section(i, { terms: swap(s.terms, j, { ...t, term }) })} />
              <Edit className="sg-def" value={t.def} label={`Meaning of ${t.term}`} placeholder="Add the meaning" onChange={(def) => section(i, { terms: swap(s.terms, j, { ...t, def }) })} />
              <span className="sg-tools">
                {t.term.trim().length > 1 && <Link href={searchHref(t.term.slice(0, 150))}>Find videos</Link>}
                <button type="button" className="study-x" aria-label={`Remove ${t.term || "term"}`} onClick={() => section(i, { terms: drop(s.terms, j) })}>×</button>
              </span>
            </div>
          ))}
          <button type="button" className="btn-link" onClick={() => section(i, { terms: [...s.terms, { term: "", def: "" }] })}>Add a term</button>
          <p className="sg-label">Main points</p>
          {s.points.map((p, j) => (
            <div key={j} className="sg-row is-point">
              <Edit value={p} label="Main point" placeholder="Main point" onChange={(v) => section(i, { points: swap(s.points, j, v) })} />
              <span className="sg-tools"><button type="button" className="study-x" aria-label="Remove point" onClick={() => section(i, { points: drop(s.points, j) })}>×</button></span>
            </div>
          ))}
          <button type="button" className="btn-link" onClick={() => section(i, { points: [...s.points, ""] })}>Add a point</button>
        </section>
      ))}

      <section className="sg-section">
        <h2 className="sg-head">Practice questions</h2>
        {guide.questions.map((q, j) => (
          <div key={j} className="sg-row is-question">
            <span className="sg-num">{j + 1}.</span>
            <div>
              <Edit className="sg-term" value={q.q} label={`Question ${j + 1}`} placeholder="Question" onChange={(v) => save({ questions: swap(guide.questions, j, { ...q, q: v }) })} />
              <Edit value={q.a} label={`Answer ${j + 1}`} placeholder="Add the answer" onChange={(v) => save({ questions: swap(guide.questions, j, { ...q, a: v }) })} />
            </div>
            <span className="sg-tools"><button type="button" className="study-x" aria-label={`Remove question ${j + 1}`} onClick={() => save({ questions: drop(guide.questions, j) })}>×</button></span>
          </div>
        ))}
        <button type="button" className="btn-link" onClick={() => save({ questions: [...guide.questions, { q: "", a: "" }] })}>Add a question</button>
      </section>

      {/* Only shows on paper. The quiz version has just the questions, with answers on their own page left out. */}
      <div className="sg-print" aria-hidden="true">
        <h1>{guide.title}</h1>
        {answers && guide.sections.map((s, i) => (
          <div key={i}>
            {s.name && <h2>{s.name}</h2>}
            {s.terms.filter((t) => t.term).map((t, j) => <p key={j}><strong>{t.term}:</strong> {t.def || "______________________________"}</p>)}
            {s.points.some(Boolean) && <ul>{s.points.filter(Boolean).map((p, j) => <li key={j}>{p}</li>)}</ul>}
          </div>
        ))}
        {guide.questions.length > 0 && (
          <>
            <h2>Practice questions</h2>
            <ol>{guide.questions.map((q, j) => <li key={j}>{q.q}{!answers && <><br /><br />______________________________________________</>}</li>)}</ol>
          </>
        )}
        {answers && guide.questions.length > 0 && (
          <div className="sg-answers">
            <h2>Answers</h2>
            <ol>{guide.questions.map((q, j) => <li key={j}>{q.a || "______________________________"}</li>)}</ol>
          </div>
        )}
      </div>
    </div>
  );
}
