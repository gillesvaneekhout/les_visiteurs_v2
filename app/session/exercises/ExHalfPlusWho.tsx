/**
 * ExHalfPlusWho — compound: who said it AND what's the ending?
 *
 * Shows the first half of a quote with the speaker hidden. User picks
 * a character AND the correct ending. Both must be right.
 *
 * Wave 1b: hard-coded to v2-q22 (Jacquart's twister threat). Wave 1c
 * will derive from the actual quote_id (split at midpoint, sample 3
 * other endings from same-character quotes).
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import type { CharacterKey } from "@/lib/seed/quotes";

interface ExHalfPlusWhoProps {
  quoteId: string;
  onAnswer: (ok: boolean) => void;
}

const CHARACTERS: CharacterKey[] = [
  "Godefroy",
  "Jacquouille",
  "Jacquart",
  "Béatrice",
];

export function ExHalfPlusWho({ onAnswer }: ExHalfPlusWhoProps) {
  // The first half — drives the question
  const firstHalf =
    "Je vous préviens, je vais appeler mon excellent ami le préfet Sylvain Wilbo,";

  const endings = [
    { id: "e1", text: "et y en a qui vont twister !", correct: true },
    { id: "e2", text: "et qu'on lui pèle le jonc !" },
    { id: "e3", text: "et on déroulera, Gilbert !" },
  ];

  const [who, setWho] = useState<CharacterKey | null>(null);
  const [end, setEnd] = useState<string | null>(null);

  // Both must be right. Speaker = Jacquart, ending = e1.
  const ok = who === "Jacquart" && end === "e1";

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-vellum-dim">
        ◆ Qui parle&nbsp;? Et la suite&nbsp;?
      </div>

      {/* The first-half quote — left bar marks it as a quote */}
      <div
        className="mt-3 mb-4 rounded-r-card border-l-4 border-gr-gold px-4 py-4"
        style={{ background: "rgba(232,215,166,0.04)" }}
      >
        <div className="t-quote text-lg leading-snug text-gr-gold-bright">
          « {firstHalf}…
        </div>
      </div>

      {/* Speaker grid — 4 characters with sigils */}
      <div className="mb-1 text-[11px] uppercase tracking-rune text-gr-vellum-dim">
        1. Qui parle&nbsp;?
      </div>
      <div className="mb-3 grid grid-cols-4 gap-1.5">
        {CHARACTERS.map((c) => {
          const sel = who === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setWho(c)}
              className="flex flex-col items-center gap-1 rounded-sharp p-2 transition"
              style={{
                background: sel
                  ? "rgba(255,214,107,0.12)"
                  : "rgba(232,215,166,0.04)",
                border: `1px solid ${sel ? "#FFD66B" : "rgba(233,185,73,0.18)"}`,
                cursor: "pointer",
              }}
              aria-pressed={sel}
            >
              <Sigil name={c} size={26} />
              <span className="font-display text-[9.5px] font-bold text-gr-vellum">
                {c.length > 9 ? c.slice(0, 8) + "." : c}
              </span>
            </button>
          );
        })}
      </div>

      {/* Ending list */}
      <div className="mb-1 text-[11px] uppercase tracking-rune text-gr-vellum-dim">
        2. … et la chute&nbsp;?
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        {endings.map((o) => {
          const sel = end === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setEnd(o.id)}
              className="rounded-sharp px-3 py-2.5 text-left text-sm transition"
              style={{
                background: sel
                  ? "rgba(255,214,107,0.12)"
                  : "rgba(232,215,166,0.04)",
                border: `1px solid ${sel ? "#FFD66B" : "rgba(233,185,73,0.18)"}`,
                color: "#E8D7A6",
              }}
              aria-pressed={sel}
            >
              … {o.text}
            </button>
          );
        })}
      </div>

      <Button
        variant="gold"
        fullWidth
        disabled={!who || !end}
        onClick={() => onAnswer(ok)}
        className="mt-4"
      >
        Vérifier
      </Button>
    </div>
  );
}
