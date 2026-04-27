/**
 * ExIntrus — "Trouve l'intrus"
 *
 * Show 4 quote cards. 3 share a hidden theme; 1 is the odd one out.
 * Player picks the intruder. After submit, the verdict drawer reveals
 * the theme + a short explanation.
 *
 * This is the only exercise NOT driven by a single quoteId — instead
 * it's driven by the ration_id (deterministic puzzle picking via
 * `pickIntrusPuzzle()`). The slot-4 quoteId from the ration is
 * intentionally ignored here; the puzzle is its own unit of content.
 *
 * Wave 6c rationale:
 *   The trilogy's comedy is largely categorical — medieval insults vs
 *   modern, archaic objects-renamed vs modern names, chivalric jurons
 *   vs modern expletives. Find-the-intruder turns those categories
 *   into puzzles the player has to *think* about rather than just
 *   word-recognize. Different cognitive workout from the other slots.
 */

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import { getIntrusExercise } from "@/lib/session/exercise-data";

interface ExIntrusProps {
  /** ration_id from useRationToday() — drives deterministic puzzle picking. */
  rationId: number;
  /**
   * Called with `true` if the user picked the intruder.
   * Second arg is the explanation, surfaced by SessionRunner via the
   * `lecture` payload to the verdict drawer.
   */
  onAnswer: (ok: boolean, payload: { theme: string; explanation: string }) => void;
}

export function ExIntrus({ rationId, onAnswer }: ExIntrusProps) {
  // Memo so re-render doesn't re-shuffle. SessionRunner re-keys the
  // parent on `step` so a fresh mount gives a fresh shuffle when the
  // slot first activates.
  const ex = useMemo(() => getIntrusExercise(rationId), [rationId]);

  const [pick, setPick] = useState<string | null>(null);

  if (!ex) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gr-vellum-dim">
        Aucun intrus prêt aujourd&apos;hui.
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-vellum-dim">
        ◆ L&apos;intrus
      </div>
      <div className="mt-1 mb-4 font-display text-[13px] font-bold text-gr-vellum">
        Trouve l&apos;intrus parmi ces quatre.
      </div>

      {/* The 4 cards — quote text + small speaker badge. We don't show
          the theme here (revealed in verdict). Each card is large
          enough to read but tight enough to fit 4 on a phone. */}
      <div className="flex flex-1 flex-col gap-2">
        {ex.cards.map((c) => {
          const sel = pick === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setPick(c.id)}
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
              <div className="mb-1.5 flex items-center gap-1.5 text-[10px] uppercase tracking-rune text-gr-vellum-dim">
                <Sigil name={c.speaker} size={16} />
                <span>{c.speaker}</span>
              </div>
              <div>{c.text}</div>
            </button>
          );
        })}
      </div>

      <Button
        variant="gold"
        fullWidth
        disabled={!pick}
        onClick={() => {
          const chosen = ex.cards.find((c) => c.id === pick);
          onAnswer(Boolean(chosen?.correct), {
            theme: ex.theme,
            explanation: ex.explanation,
          });
        }}
        className="mt-4"
      >
        C&apos;est lui !
      </Button>
    </div>
  );
}
