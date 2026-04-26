/**
 * ExHalfPlusWho — compound: who said it AND what's the ending?
 *
 * Shows the first half of a quote with the speaker hidden. User picks
 * a character AND the correct ending. Both must be right.
 *
 * Wave 1c bugfix (issue #15): the Wave 1b implementation hardcoded the
 * v2-q22 example. Fixed by deriving everything from the active quoteId
 * via lib/session/exercise-data.getHalfPlusWhoExercise.
 */

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import { getHalfPlusWhoExercise } from "@/lib/session/exercise-data";

interface ExHalfPlusWhoProps {
  quoteId: string;
  onAnswer: (ok: boolean) => void;
}

export function ExHalfPlusWho({ quoteId, onAnswer }: ExHalfPlusWhoProps) {
  const ex = useMemo(() => getHalfPlusWhoExercise(quoteId), [quoteId]);

  const [whoPick, setWhoPick] = useState<string | null>(null);
  const [endPick, setEndPick] = useState<string | null>(null);

  // Both must be right. The endings carry a `correct` flag; speakers
  // are matched by string equality against `correctSpeaker`.
  const ok =
    whoPick === ex.correctSpeaker &&
    Boolean(ex.endings.find((e) => e.id === endPick)?.correct);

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
          « {ex.firstHalf}…
        </div>
      </div>

      {/* Speaker grid — 4 characters with sigils */}
      <div className="mb-1 text-[11px] uppercase tracking-rune text-gr-vellum-dim">
        1. Qui parle&nbsp;?
      </div>
      <div className="mb-3 grid grid-cols-4 gap-1.5">
        {ex.speakers.map((c) => {
          const sel = whoPick === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setWhoPick(c)}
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
        {ex.endings.map((o) => {
          const sel = endPick === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setEndPick(o.id)}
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
        disabled={!whoPick || !endPick}
        onClick={() => onAnswer(ok)}
        className="mt-4"
      >
        Vérifier
      </Button>
    </div>
  );
}
