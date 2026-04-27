/**
 * Verdict drawer — slides up from the bottom after each exercise.
 *
 * Shows:
 *   - corner wax-mark (gold or red)
 *   - "lecture" panel: full quote with capitalized words highlighted
 *     (only on success, only if a `lecture` payload was passed)
 *   - speaker reaction line from the voice bank
 *   - if the user missed: a "la parole exacte" panel with the right answer
 *   - a "continue" button
 *
 * Animation:
 *   framer-motion translates the panel up from y=100% with opacity 0,
 *   spring physics. Tapping "Continuer" calls onNext which the parent
 *   uses to clear the verdict and advance the step.
 */

"use client";

import { motion } from "framer-motion";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import { quotes, type CharacterKey } from "@/lib/seed/quotes";
import { pickVoice, type VoiceLine } from "@/lib/seed/voice";
import { useEffect, useMemo } from "react";
import { playQuoteAudio, playVoiceLine } from "@/lib/audio/player";

interface VerdictProps {
  ok: boolean;
  /** The exact target line — shown in the "la parole exacte" panel on miss. */
  target: string;
  /**
   * Optional: full quote + speaker. Shows the "lecture" panel on success.
   * For Intrus puzzles, also carries an optional `intrus` field with
   * theme + explanation that replaces the standard lecture panel and
   * shows on BOTH success and miss. Same shape for Anachronisme via
   * the `anachronism` field.
   */
  lecture:
    | {
        full: string;
        who: string;
        intrus?: { theme: string; explanation: string };
        anachronism?: { medievalName: string; scene?: string };
        charabia?: { word: string; real: string };
      }
    | null;
  /**
   * Quote ID being verdicted — used to look up the original-film clip
   * in audio-urls. When the drawer opens we autoplay the quote audio
   * (success only) so the user hears the line they just nailed.
   */
  quoteId?: string;
  onNext: () => void;
}

export function Verdict({ ok, target, lecture, quoteId, onNext }: VerdictProps) {
  // Pick a reaction line. We memo by `ok` so re-renders don't shuffle
  // the line mid-display; the user sees one consistent reaction per
  // verdict.
  const reaction: VoiceLine = useMemo(
    () =>
      ok
        ? pickVoice("success_quick")
        : pickVoice("fail_soft"),
    [ok]
  );

  // ── Play audio when the drawer opens ──
  // Two clips compete for attention here:
  //   1. The original-film quote clip (only on success — celebrating
  //      the correct answer with the actual line).
  //   2. The voice-bank reaction (Jacquouille/Godefroy, both branches).
  //
  // Strategy: prefer the quote clip on success (it's the centerpiece
  // of the screen — see the "◆ La parole, en entier" panel). The
  // reaction line still has its text caption rendered below, with its
  // own play button if audio is available. On miss there's no quote
  // clip to play (the user got it wrong, no rewarded reveal), so we
  // play the reaction directly to underline the correction.
  //
  // Both calls go through the player module which:
  //   - looks up the URL (no-op if missing — common case for now)
  //   - respects voice_pref='mute'
  //   - shares one Audio element so they can't overlap
  useEffect(() => {
    if (ok && quoteId) {
      playQuoteAudio(quoteId);
    } else if (!ok) {
      playVoiceLine(reaction);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Highlight ALL-CAPS multi-letter words within the lecture text — these
  // are the cloze answers, the words the user just slotted in.
  const renderHilite = (text: string) => {
    const parts = text.split(/(\b[A-ZÉÈÀÊÎÔÛÇ]{3,}\b)/);
    return parts.map((p, i) =>
      /^[A-ZÉÈÀÊÎÔÛÇ]{3,}$/.test(p) ? (
        <span
          key={i}
          // Highlight: gold + gold underline. Reads as "this is the punch word."
          style={{
            color: "#FFD66B",
            borderBottom: "2px solid #E9B949",
            padding: "0 2px",
          }}
        >
          {p}
        </span>
      ) : (
        <span key={i}>{p}</span>
      )
    );
  };

  // Show the "la parole en entier" panel only on success AND if we have
  // a lecture payload. On miss we already show the right answer.
  // Intrus / Anachronisme / Charabia override this: they have their
  // own reveal panels that show on both success and miss (the player
  // needs the "ah-ha" either way).
  const isIntrus = Boolean(lecture?.intrus);
  const isAnachronism = Boolean(lecture?.anachronism);
  const isCharabia = Boolean(lecture?.charabia);
  const showStandardLecture =
    ok && lecture && !isIntrus && !isAnachronism && !isCharabia;
  const showIntrusPanel = isIntrus;
  const showAnachronismPanel = isAnachronism;
  const showCharabiaPanel = isCharabia;

  return (
    <motion.div
      // Spring up from the bottom — fast enough not to feel laggy.
      initial={{ y: "100%", opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: "100%", opacity: 0 }}
      transition={{ type: "spring", damping: 26, stiffness: 280 }}
      role="dialog"
      aria-modal="true"
      aria-label={ok ? "Verdict — réussite" : "Verdict — manqué"}
      className="absolute inset-x-0 bottom-0 px-4 pb-6 pt-5"
      style={{
        background:
          "linear-gradient(180deg, #1A130A 0%, #0E0905 100%)",
        borderTop: `1px solid ${ok ? "rgba(233,185,73,0.55)" : "rgba(200,57,42,0.55)"}`,
        boxShadow: ok
          ? "0 -1px 0 rgba(255,214,107,0.18), 0 -10px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(255,214,107,0.06)"
          : "0 -1px 0 rgba(200,57,42,0.18), 0 -10px 32px rgba(0,0,0,0.7), inset 0 1px 0 rgba(200,57,42,0.05)",
      }}
    >
      {/* Corner wax-mark — small dot above the drawer's top edge */}
      <div
        aria-hidden
        className="absolute left-1/2 -top-2.5 h-4 w-4 -translate-x-1/2 rounded-full border border-gr-ink-2"
        style={{
          background: ok ? "#E9B949" : "#C8392A",
          boxShadow: ok
            ? "0 0 16px rgba(233,185,73,0.4)"
            : "0 0 16px rgba(200,57,42,0.4)",
        }}
      />

      {/* The lecture — full quote with highlighted answer (success only) */}
      {showStandardLecture && (
        <div className="mb-3 border-b border-gr-gold/20 px-1 pb-3">
          <div className="mb-1.5 text-center font-display text-[9.5px] uppercase tracking-rune-wide text-gr-vellum-dim">
            ◆ La parole, en entier
          </div>
          <div className="t-quote text-center text-lg leading-snug text-gr-vellum">
            {renderHilite(lecture!.full)}
          </div>
          <div className="mt-1.5 text-center text-[11px] italic text-gr-vellum-dim">
            — {lecture!.who}, dans la voix
          </div>
        </div>
      )}

      {/* Intrus reveal — theme + explanation. Shows on BOTH success and
          miss because the player needs the "ah-ha" either way. Replaces
          both the standard lecture panel (success branch) AND the "parole
          exacte" panel (miss branch — for Intrus there's no single line
          to surface, the explanation IS the reveal). */}
      {showIntrusPanel && (
        <div className="mb-3 border-b border-gr-gold/20 px-1 pb-3">
          <div className="mb-1.5 text-center font-display text-[9.5px] uppercase tracking-rune-wide text-gr-vellum-dim">
            ◆ Le thème
          </div>
          <div className="t-quote text-center text-lg leading-snug text-gr-vellum">
            {lecture!.intrus!.theme}
          </div>
          <div className="mt-2 text-[12.5px] leading-relaxed text-gr-vellum-dim">
            {lecture!.intrus!.explanation}
          </div>
        </div>
      )}

      {/* Charabia reveal — Wave 7d. Show the word + the real
          definition. Without this panel, missing a Charabia question
          surfaced the source quote text under "La parole exacte"
          which read as a non-sequitur (player picked a definition,
          not a quote). Shows on success AND miss so the definition
          gets reinforced either way. The {ok ? "✓" : "✗"} badge in
          the corner reaction strip below makes the right/wrong
          status unambiguous. */}
      {showCharabiaPanel && (
        <div className="mb-3 border-b border-gr-gold/20 px-1 pb-3">
          <div className="mb-1.5 text-center font-display text-[9.5px] uppercase tracking-rune-wide text-gr-vellum-dim">
            ◆ Le mot
          </div>
          <div className="t-quote text-center text-2xl font-black leading-tight text-gr-gold-bright">
            « {lecture!.charabia!.word} »
          </div>
          <div className="mt-2 text-center text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            signifie
          </div>
          <div className="mt-1 text-[13px] leading-relaxed text-gr-vellum">
            {lecture!.charabia!.real}
          </div>
        </div>
      )}

      {/* Anachronisme reveal — show the medieval renaming + a scene cue
          for context. Same logic as Intrus: shows on success AND miss,
          replaces the standard panels. The "what was the right object"
          information is implicit (the player saw the options); the
          reveal anchors the renaming to a film moment. */}
      {showAnachronismPanel && (
        <div className="mb-3 border-b border-gr-gold/20 px-1 pb-3">
          <div className="mb-1.5 text-center font-display text-[9.5px] uppercase tracking-rune-wide text-gr-vellum-dim">
            ◆ L&apos;anachronisme
          </div>
          <div className="t-quote text-center text-lg leading-snug text-gr-vellum">
            « {lecture!.anachronism!.medievalName} »
          </div>
          {lecture!.anachronism!.scene && (
            <div className="mt-2 text-[12.5px] leading-relaxed text-gr-vellum-dim">
              {lecture!.anachronism!.scene}
            </div>
          )}
        </div>
      )}

      {/* Reaction line — speaker sigil + voice line */}
      <div className="flex items-center gap-3">
        <div
          className="grid h-12 w-12 place-items-center rounded-card"
          style={{
            background: "rgba(0,0,0,0.5)",
            border: "1px solid rgba(255,214,107,0.28)",
          }}
        >
          <Sigil name={reaction.who} size={36} />
        </div>
        <div className="flex-1">
          <div
            className="font-display text-[11px] font-black uppercase tracking-rune"
            style={{ color: ok ? "#E9B949" : "#C4A867" }}
          >
            {reaction.who} {ok ? "· verdict" : "· erreur"}
          </div>
          <div
            className="t-quote mt-0.5 text-lg leading-tight"
            style={{ color: ok ? "#FFD66B" : "#E9C9A8" }}
          >
            {reaction.line}
          </div>
        </div>
      </div>

      {/* On miss: show the exact correct answer + speaker (issue #10).
          Skipped for Intrus / Anachronisme / Charabia because their
          reveal panels above already carry the "ah-ha" — those
          exercises don't have a single "right line" to display
          alongside the reveal. */}
      {!ok && target && !isIntrus && !isAnachronism && !isCharabia && (
        <div
          className="mt-3 rounded-sharp border-l-2 border-gr-blood-bright px-3 py-2.5"
          style={{
            background: "rgba(200,57,42,0.08)",
            border: "1px solid rgba(200,57,42,0.3)",
            borderLeft: "2px solid #C8392A",
          }}
        >
          <div className="text-[10px] uppercase tracking-rune text-gr-vellum-3">
            ◆ La parole exacte
          </div>
          <div className="mt-0.5 font-display text-[15px] font-bold text-gr-gold-bright">
            {target}
          </div>
          {/*
            Speaker attribution — issue #10. We look up the quote in
            the static corpus by quoteId. lecture takes precedence (it
            came directly from cloze-data and already carries `who`),
            else we resolve from quotes.ts. Falls back to nothing if
            the quote isn't in the corpus (defensive — shouldn't happen).
          */}
          {(() => {
            const speaker: CharacterKey | string | null =
              lecture?.who ??
              (quoteId
                ? (quotes.find((q) => q.id === quoteId)?.chr ?? null)
                : null);
            if (!speaker) return null;
            return (
              <div className="mt-1.5 flex items-center gap-1.5 text-[10.5px] text-gr-vellum-dim">
                <Sigil
                  name={speaker as CharacterKey}
                  size={14}
                />
                <span className="t-rune tracking-rune">{speaker}</span>
              </div>
            );
          })()}
        </div>
      )}

      <Button
        variant="gold"
        fullWidth
        onClick={onNext}
        className="mt-4"
      >
        {ok ? "✓ Continuer" : "Compris, mortecouille"}
      </Button>
    </motion.div>
  );
}
