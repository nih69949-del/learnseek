"use client";

import { useState } from "react";
import type { Card } from "@/lib/guide";

export default function Flashcards({ cards, onDone }: { cards: Card[]; onDone: () => void }) {
  // Cards you miss go to the back of the pile until you get them all.
  const [pile, setPile] = useState(cards);
  const [flipped, setFlipped] = useState(false);
  const card = pile[0];

  if (!card) {
    return (
      <div className="empty">
        <p>You got all {cards.length}.</p>
        <div className="fc-buttons">
          <button type="button" className="btn-primary" onClick={() => { setPile(cards); setFlipped(false); }}>Go again</button>
          <button type="button" className="btn-ghost" onClick={onDone}>Back to guide</button>
        </div>
      </div>
    );
  }
  const next = (got: boolean) => {
    setPile(got ? pile.slice(1) : [...pile.slice(1), card]);
    setFlipped(false);
  };
  return (
    <div>
      <div className="sg-bar">
        <button type="button" className="btn-ghost" onClick={onDone}>Back to guide</button>
        <span className="muted">{pile.length} left of {cards.length}</span>
      </div>
      <button type="button" className="fc-card" onClick={() => setFlipped(!flipped)} aria-live="polite">
        <span>{flipped ? card.back : card.front}</span>
        <small>{flipped ? "Answer" : "Tap to see the answer"}</small>
      </button>
      <div className="fc-buttons">
        {flipped && (
          <>
            <button type="button" className="btn-ghost" onClick={() => next(false)}>Try again later</button>
            <button type="button" className="btn-primary" onClick={() => next(true)}>Got it</button>
          </>
        )}
      </div>
    </div>
  );
}
