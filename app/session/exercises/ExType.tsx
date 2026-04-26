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
 * Wave 1b hard-codes the target to "Mortecouille !" (v2-q31). Wave 1c
 * will look it up from the corpus and synthesize a hint dynamically.
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";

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
    .replace(/[!,.?;:'"\s-]/g, "")
    .replace(/[éèê]/g, "e")
    .replace(/[àâ]/g, "a")
    .replace(/[ô]/g, "o")
    .replace(/[ùû]/g, "u")
    .replace(/[ç]/g, "c");
}

export function ExType({ onAnswer }: ExTypeProps) {
  const target = "Mortecouille !";

  const [val, setVal] = useState("");
  const ok = normalize(val) === normalize(target);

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
          <Sigil name="Godefroy" size={28} />
          <div>
            <div className="font-display text-[13px] font-black uppercase tracking-wider text-gr-gold-bright">
              GODEFROY
            </div>
            <div className="text-[10.5px] text-gr-vellum-dim">
              en colère, lâche son juron favori
            </div>
          </div>
        </div>
        <div className="text-xs italic leading-snug text-gr-vellum-3">
          Indice&nbsp;: 1 mot, finit par «&nbsp;ouille&nbsp;».
          13 lettres.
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
