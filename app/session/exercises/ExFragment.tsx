/**
 * ExFragment — "D'où vient ce mot ?"
 *
 * Show a striking 1-2 word fragment from a quote (capitalized in big
 * Cinzel-ish display). User picks which of 4 quotes contains it.
 *
 * Wave 1c bugfix (issue #15): the Wave 1b implementation hardcoded
 * fragment + options to the prototype's example. The verdict drawer
 * meanwhile read the REAL step quote from quotes.ts, causing a
 * mismatch (e.g. fragment "glairer" + verdict "Ils ont défenestré
 * Derrick"). Fixed by deriving everything from the actual `quoteId`
 * via lib/session/exercise-data.getFragmentExercise.
 */

"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { playQuoteAudio } from "@/lib/audio/player";
import { getQuoteAudioUrl } from "@/lib/seed/audio-urls";
import { getFragmentExercise } from "@/lib/session/exercise-data";

interface ExFragmentProps {
  quoteId: string;
  /** Called with `true` if the user got it right. */
  onAnswer: (ok: boolean) => void;
}

export function ExFragment({ quoteId, onAnswer }: ExFragmentProps) {
  // Build the exercise once per mount. SessionRunner re-keys the parent
  // on `step` so a fresh ExFragment mounts when the slot advances —
  // which means new mount → new shuffle → different distractor order.
  // That's intentional: refresh-mid-step gives different placement,
  // which protects against rote pattern memorization.
  const ex = useMemo(() => getFragmentExercise(quoteId), [quoteId]);

  const [pick, setPick] = useState<string | null>(null);

  return (
    <div className="flex flex-1 flex-col p-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-vellum-dim">
        ◆ Le fragment
      </div>
      <div className="mt-1 mb-4 font-display text-[13px] font-bold text-gr-vellum">
        D&apos;où vient ce mot&nbsp;?
      </div>

      {/* The fragment — big and centered, parchment-on-leather */}
      <div
        className="mb-4 rounded-card border border-gr-gold-deep px-4 py-7 text-center"
        style={{
          background: "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
          boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)",
        }}
      >
        <div
          className="font-display text-4xl font-black text-gr-gold-bright"
          style={{ letterSpacing: "-0.01em" }}
        >
          {ex.fragment}
        </div>
        {/*
          Subtitle was hardcoded to "vieux français" in Wave 1b when the
          fragment was always Jacquouille's "glairer". Now that the
          fragment word comes from the active quote's curated punch word
          (which can be modern, like "défenestré" or "twister"), that
          label was misleading. Dropped — let the word speak for itself.
        */}
        {/*
          "Écouter la voix" button — Wave 4c.
          Only renders when there's actually audio for this quote in
          lib/seed/audio-urls.ts. This is the prototype's "play the
          fragment" beat: tap to hear the line spoken in the original
          voice as a hint. We deliberately don't autoplay here — the
          fragment exercise expects the user to recognize the line from
          text alone first, with audio as an opt-in clue.
        */}
        {getQuoteAudioUrl(quoteId) && (
          <button
            type="button"
            onClick={() => playQuoteAudio(quoteId)}
            aria-label="Écouter le fragment dans la voix originale"
            className="mt-3 inline-flex items-center gap-1.5 rounded-sharp px-3 py-1.5 text-[11px] uppercase tracking-rune"
            style={{
              border: "1px solid rgba(233,185,73,0.35)",
              background: "rgba(0,0,0,0.4)",
              color: "#FFD66B",
            }}
          >
            <span aria-hidden>▶</span> Écouter la voix
          </button>
        )}
      </div>

      {/* The 4 candidate quotes */}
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
          onAnswer(Boolean(chosen?.correct));
        }}
        className="mt-4"
      >
        Vérifier
      </Button>
    </div>
  );
}
