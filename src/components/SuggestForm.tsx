"use client";

import Link from "next/link";
import { useState } from "react";

const KINDS = [
  { value: "idea", label: "Idea" },
  { value: "problem", label: "Problem" },
  { value: "other", label: "Other" },
] as const;

export default function SuggestForm() {
  const [kind, setKind] = useState<(typeof KINDS)[number]["value"]>("idea");
  const [text, setText] = useState("");
  const [contact, setContact] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);

  if (state === "sent") {
    return (
      <div className="suggest-done" role="status">
        <p><strong>Thanks, we got it.</strong></p>
        <p className="muted">Your suggestion helps decide what gets built next.</p>
        <p>
          <button type="button" className="btn-ghost" onClick={() => { setText(""); setContact(""); setState("idle"); }}>Send another</button>{" "}
          <Link href="/" className="btn-ghost">Back to search</Link>
        </p>
      </div>
    );
  }

  return (
    <form
      className="suggest-form"
      onSubmit={async (e) => {
        e.preventDefault();
        const website = (e.currentTarget.elements.namedItem("website") as HTMLInputElement | null)?.value ?? "";
        setState("sending");
        setError(null);
        try {
          const res = await fetch("/api/suggest", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text, kind, contact, website }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) throw new Error(body.error || "Something went wrong.");
          setState("sent");
        } catch (err) {
          setError((err as Error).message);
          setState("idle");
        }
      }}
    >
      <fieldset>
        <legend>What kind?</legend>
        <div className="chips">
          {KINDS.map((k) => (
            <button key={k.value} type="button" className="chip" aria-pressed={kind === k.value} onClick={() => setKind(k.value)}>
              {k.label}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="field">
        <span>Your suggestion</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={1000}
          required
          placeholder={kind === "problem" ? "What happened, and what did you search for?" : "e.g. Add a filter for videos with captions"}
        />
        <small className="muted">{text.length}/1000</small>
      </label>

      <label className="field">
        <span>Email or username <span className="muted">(optional, if you want a reply)</span></span>
        <input type="text" value={contact} onChange={(e) => setContact(e.target.value)} maxLength={120} autoComplete="email" />
      </label>

      {/* Hidden from people; catches bots. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp" />

      {error && <p className="form-error" role="alert">{error}</p>}

      <button type="submit" className="btn-primary" disabled={state === "sending" || text.trim().length < 3}>
        {state === "sending" ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
