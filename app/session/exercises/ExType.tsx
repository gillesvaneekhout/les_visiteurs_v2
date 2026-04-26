/**
 * ExType — type the juron from a hint.
 *
 * Single text input. We compare with normalized matching:
 *   - lowercase
 *   - strip whitespace + punctuation
 *   - drop accents (é → e, è → e)
 *
 * That way "Mortecouille" / "mortecouille!" / "morte couille" all match.
 *
 * Wave 1c bugfix (issue #15): the Wave 1b implementation hardcoded the
 * target to "Mortecouille !" and the speaker to Godefroy. Fixed by
 * pulling target + speaker + hint from getTypeExercise. Target is now
 * the curated cloze punch word per quote — typing the full quote would
 * be brutal for long lines.
 */

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import { getTypeExercise } from "@/lib/session/exercise-data";

interface ExTypeProps {
  quoteId: string;
  onAnswer: (ok: boolean) => void;
}

/**
 * Strip punctuation, whitespace, accents — used to compare typed input
 * with the target. We're testing recall, not orthography.
 */
function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[!,.?;:'"\s\-]/g, "")
    .replace(/[éèêë]/g, "e")
    .replace(/[àâä]/g, "a")
    .replace(/[ôö]/g, "o")
    .replace(/[ùûü]/g, "u")
    .replace(/[îï]/g, "i")
    .replace(/[ç]/g, "c");
}

export function ExType({ quoteId, onAnswer }: ExTypeProps) {
  const ex = useMemo(() => getTypeExercise(quoteId), [quoteId]);

  const [val, setVal] = useState("");
  const ok = normalize(val) === normalize(ex.target);

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-vellum-dim">
        ◆ Tape le juron
      </div>

      {/* Hint card — speaker + clue */}
      <div
        className="mt-3 rounded-card border border-gr-gold/30 p-3.5"
        style={{ background: "rgba(232,215,166,0.04)" }}
      >
        <div className="mb-2 flex items-center gap-2.5">
          <Sigil name={ex.speaker} size={28} />
          <div>
            <div className="font-display text-[13px] font-black uppercase tracking-wider text-gr-gold-bright">
              {ex.speaker.toUpperCase()}
            </div>
            <div className="text-[10.5px] text-gr-vellum-dim">{ex.cue}</div>
          </div>
        </div>
        <div className="text-xs italic leading-snug text-gr-vellum-3">
          {ex.hint}
        </div>
      </div>

      {/* The text input — big, centered, gold-on-dark */}
      <div className="flex flex-1 items-center justify-center py-6">
        <input
          autoFocus
          value={val}
          onChange={(e) => setVal(e.target.value)}
          placeholder="Tape ici…"
          aria-label="Tape le juron"
          className="w-full border-b-2 border-gr-gold-deep bg-transparent px-1 py-2 text-center font-display text-3xl font-black text-gr-gold-bright outline-none placeholder:text-gr-vellum-dim/30"
        />
      </div>

      <Button
        variant="gold"
        fullWidth
        disabled={!val}
        onClick={() => onAnswer(ok)}
      >
        Vérifier
      </Button>
    </div>
  );
}
