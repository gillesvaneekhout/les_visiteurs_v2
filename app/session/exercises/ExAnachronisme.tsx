/**
 * ExAnachronisme — "Que renomme-t-il ainsi ?"
 *
 * Show one of the trilogy's medieval-style renamings of a modern
 * object — "la boîte à troubadours", "le chariot du diable",
 * "l'eau qui pique" — and ask the player to pick the modern object
 * behind it from 4 options. 3 are wrong but plausible.
 *
 * Why this exercise (Wave 7a)
 * ───────────────────────────
 * Replaces ExType (the typing-the-juron slot) which Gilles flagged as
 * not fun — typing breaks the recognition-quiz flow of the rest of
 * the loop. ExAnachronisme uses the same multi-choice mechanic as
 * Charabia/Intrus but tests a different cognitive skill: *translating*
 * the trilogy's medieval-rebrand vocabulary to its modern target.
 * Highly fan-recognizable, no typing.
 *
 * Engine contract:
 *   - getAnachronismExercise(rationId) drives deterministic puzzle
 *     picking (same pattern as Intrus). Returns null only if the
 *     catalogue is empty (defensive — never in practice).
 *   - SessionRunner falls back to ExCloze on the slot quoteId in the
 *     null branch.
 */

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import { getAnachronismExercise } from "@/lib/session/exercise-data";

interface ExAnachronismeProps {
  /** ration_id from useRationToday() — part of the puzzle seed. */
  rationId: number;
  /**
   * Current ration's quote_ids — combined with rationId in the puzzle
   * seed so regenerate (same rationId, fresh quote_ids) yields a
   * different puzzle. Without this, the anachronism stayed locked to
   * one entry per day no matter how many times the player regenerated.
   */
  quoteIds: string[];
  /**
   * Called with `true` if the user picked the right modern object.
   * Second arg is the scene cue (if any) — folded into the verdict
   * lecture for a film-anchored reveal.
   */
  onAnswer: (
    ok: boolean,
    payload: { medievalName: string; scene?: string }
  ) => void;
}

export function ExAnachronisme({
  rationId,
  quoteIds,
  onAnswer,
}: ExAnachronismeProps) {
  // Memo so re-render doesn't re-shuffle. SessionRunner re-keys on `step`
  // so a fresh mount gives a fresh shuffle when the slot first activates.
  const ex = useMemo(
    () => getAnachronismExercise(rationId, quoteIds),
    [rationId, quoteIds]
  );

  const [pick, setPick] = useState<string | null>(null);

  if (!ex) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gr-vellum-dim">
        Pas d&apos;anachronisme prêt aujourd&apos;hui.
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-vellum-dim">
        ◆ L&apos;anachronisme
      </div>
      <div className="mt-1 mb-4 font-display text-[13px] font-bold text-gr-vellum">
        Que renomme-t-il par cette expression&nbsp;?
      </div>

      {/* The medieval renaming — same big-display treatment as Fragment
          and Charabia for visual consistency across recognition slots. */}
      <div
        className="mb-3 rounded-card border border-gr-gold-deep px-4 py-7 text-center"
        style={{
          background: "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
          boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)",
        }}
      >
        <div
          className="font-display text-[28px] font-black leading-tight text-gr-gold-bright"
          style={{ letterSpacing: "-0.005em" }}
        >
          « {ex.medievalName} »
        </div>
      </div>

      {/* Speaker badge — small visual anchor reminding WHO renames it
          (Jacquouille names more things, Godefroy names with more
          gravity). Helps the player narrow down the era/object. */}
      <div className="mb-3 flex items-center gap-2 text-[11px] italic text-gr-vellum-dim">
        <Sigil name={ex.speaker} size={20} />
        <span>chez {ex.speaker}</span>
      </div>

      {/* The 4 modern-object options. Same styling as Fragment/Charabia
          for visual consistency. Options here are short noun phrases
          (1-3 words) so the buttons feel like a clean "pick one". */}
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
          onAnswer(Boolean(chosen?.correct), {
            medievalName: ex.medievalName,
            scene: ex.scene,
          });
        }}
        className="mt-4"
      >
        Vérifier
      </Button>
    </div>
  );
}
