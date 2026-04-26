/**
 * ExFragment — "D'où vient ce mot ?"
 *
 * Show a striking 1-2 word fragment from a quote (capitalized in big
 * Cinzel-ish display). User picks which of 4 quotes contains it.
 *
 * Wave 1b implementation:
 *   - Hard-coded fragment + options matching prototype's example
 *     (fragment "« glairer »", correct answer = v2-q02).
 *   - Wave 1c will derive the fragment from the actual quote_id passed
 *     in (extract a punchy 1-2 word substring) and pull distractors
 *     from same-character quotes in lib/seed/quotes.ts.
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { playQuoteAudio } from "@/lib/audio/player";
import { getQuoteAudioUrl } from "@/lib/seed/audio-urls";

interface ExFragmentProps {
  quoteId: string;
  /** Called with `true` if the user got it right. */
  onAnswer: (ok: boolean) => void;
}

export function ExFragment({ quoteId, onAnswer }: ExFragmentProps) {
  // Stub options — Wave 1c reads from corpus.
  const options = [
    {
      id: quoteId, // The right answer: passed-in quote
      text: "Arrêtez votre chariotte ! Messire veut glairer !",
    },
    {
      id: "d1",
      text: "Où sont les poulardes ? J'ai faim ! Qu'on ripaille à plein ventre !",
    },
    {
      id: "d2",
      text: "Je devais jouer au golf et je me retrouve en pleine guerre de Cent Ans.",
    },
    {
      id: "d3",
      text: "Et on lui pèlera le jonc comme au bailli du Limousin !",
    },
  ];
  const fragment = "« glairer »";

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
          background:
            "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
          boxShadow: "inset 0 0 20px rgba(0,0,0,0.5)",
        }}
      >
        <div
          className="font-display text-4xl font-black text-gr-gold-bright"
          style={{ letterSpacing: "-0.01em" }}
        >
          {fragment}
        </div>
        <div className="mt-1 text-xs italic text-gr-vellum-dim">
          « vieux français »
        </div>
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
        {options.map((o) => {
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
        onClick={() => onAnswer(pick === quoteId)}
        className="mt-4"
      >
        Vérifier
      </Button>
    </div>
  );
}
