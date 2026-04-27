/**
 * ExCharabia — "Que veut dire ce mot ?"
 *
 * Show one of the trilogy's "charabia" words (invented or archaic
 * medieval) and ask the player to pick the right definition from 4.
 *
 * Why this exercise exists (Wave 6b):
 *   The Fragment exercise asks "which quote does this word come from?"
 *   — a recognition test. Charabia asks the deeper question: "do you
 *   actually know what this word MEANS?". For a learning game about
 *   Visiteurs, this is the more interesting signal — the trilogy's
 *   comedy is half-built on its invented vocabulary, and being able to
 *   define `Mortecouille` or `pesteux` from context is a real
 *   linguistic gain.
 *
 * Engine contract:
 *   - `getCharabiaExercise(quoteId)` returns null if the iconic word
 *     of the quote isn't in `charabiaData` — SessionRunner must check
 *     for null and fall back to a Cloze exercise on the same quote.
 *   - The shuffled options array always has exactly one `correct: true`.
 */

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import { getCharabiaExercise } from "@/lib/session/exercise-data";

interface ExCharabiaProps {
  quoteId: string;
  /**
   * Called with whether the user picked correctly + the reveal payload.
   * The verdict drawer needs `word + real definition` to render the
   * "Le mot signifie : …" panel — without it, missing a Charabia
   * question shows the source quote text under "La parole exacte"
   * which is confusing (the player picked a definition, not a quote).
   */
  onAnswer: (ok: boolean, payload: { word: string; real: string }) => void;
}

export function ExCharabia({ quoteId, onAnswer }: ExCharabiaProps) {
  // Memo so a refresh-mid-step doesn't re-shuffle on every render
  // (only when quoteId changes via SessionRunner re-key).
  const ex = useMemo(() => getCharabiaExercise(quoteId), [quoteId]);

  const [pick, setPick] = useState<string | null>(null);

  // Defensive — should never trigger because SessionRunner only routes
  // to ExCharabia when isCharabiaCandidate(quoteId) is true. But the
  // type system can't prove that across the boundary, so we render a
  // friendly placeholder rather than crash.
  if (!ex) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gr-vellum-dim">
        Charabia indisponible pour {quoteId}.
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-vellum-dim">
        ◆ Le charabia
      </div>
      <div className="mt-1 mb-4 font-display text-[13px] font-bold text-gr-vellum">
        Que veut dire ce mot&nbsp;?
      </div>

      {/* The word — same big-display treatment as Fragment for visual
          consistency across vocabulary-recognition slots. */}
      <div
        className="mb-3 rounded-card border border-gr-gold-deep px-4 py-7 text-center"
        style={{
          background: "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
          boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)",
        }}
      >
        <div
          className="font-display text-4xl font-black text-gr-gold-bright"
          style={{ letterSpacing: "-0.01em" }}
        >
          « {ex.word} »
        </div>
      </div>

      {/* Speaker/context strip — small visual anchor so the player
          remembers WHO says it, helps when the word has multiple
          plausible meanings depending on the speaker. */}
      <div className="mb-3 flex items-center gap-2 text-[11px] italic text-gr-vellum-dim">
        <Sigil name={ex.speaker} size={20} />
        <span>chez {ex.speaker}</span>
      </div>

      {/* The 4 definition options. Same styling as Fragment options for
          visual consistency. */}
      <div className="flex flex-1 flex-col gap-2">
        {ex.options.map((o) => {
          const sel = pick === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setPick(o.id)}
              className="rounded-sharp px-3.5 py-3 text-left text-sm leading-snug transition"
              style={{
                background: sel
                  ? "rgba(255,214,107,0.12)"
                  : "rgba(232,215,166,0.04)",
                border: `1px solid ${sel ? "#FFD66B" : "rgba(233,185,73,0.18)"}`,
                color: "#E8D7A6",
              }}
              aria-pressed={sel}
            >
              {o.text}
            </button>
          );
        })}
      </div>

      <Button
        variant="gold"
        fullWidth
        disabled={!pick}
        onClick={() => {
          const chosen = ex.options.find((o) => o.id === pick);
          // Find the option flagged correct=true so we can surface its
          // text as the "real definition" in the verdict drawer reveal.
          const realOption = ex.options.find((o) => o.correct);
          onAnswer(Boolean(chosen?.correct), {
            word: ex.word,
            real: realOption?.text ?? "",
          });
        }}
        className="mt-4"
      >
        Vérifier
      </Button>
    </div>
  );
}
