/**
 * ExCloze — fill-in-the-blank with hand-curated distractors.
 *
 * Wave 1c-1 shipped the full corpus to `lib/seed/cloze-data.ts` (41
 * entries — every quote in `lib/seed/quotes.ts` now has a cloze
 * fixture). Wave 1c-2 swapped this import from `cloze-fixtures.ts`
 * (the Wave 1b 3-quote stub) to the full corpus.
 *
 * Multi-blank support is built in (templates can have {0}, {1}…) — most
 * entries are single-blank but a handful (longer quotes with two
 * "punch" words) use two blanks. The pager that lets the user switch
 * between blanks only renders if there's >1.
 */

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sigil } from "@/components/Sigil";
import {
  clozeData,
  type ClozeFixture,
} from "@/lib/seed/cloze-data";
import type { VerdictLecture } from "@/lib/stores/session-store";

interface ExClozeProps {
  /** Which fixture to render. Must exist in clozeData. */
  quoteId: string;
  /**
   * Called with whether the user got it right + the "lecture" payload
   * (full quote + speaker) for the verdict drawer to show on success.
   */
  onAnswer: (ok: boolean, lecture: VerdictLecture) => void;
}

export function ExCloze({ quoteId, onAnswer }: ExClozeProps) {
  // Look up the fixture. If it's missing, we render a friendly fallback —
  // this should never happen in normal flow (Wave 1c-1 covered every
  // quote in the corpus) but the type system can't prove the parent
  // only passes valid IDs.
  const fixture = clozeData[quoteId] as ClozeFixture | undefined;

  // ── Hooks ALWAYS run (rules-of-hooks) ──
  // We call useState before any early return, even when fixture is undefined.
  // Using a 1-element placeholder so the hook signatures stay stable.
  const [picks, setPicks] = useState<(string | null)[]>(() =>
    fixture ? fixture.blanks.map(() => null) : [null]
  );
  const [active, setActive] = useState(0);

  if (!fixture) {
    return (
      <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-gr-vellum-dim">
        Cloze indisponible pour {quoteId}.
      </div>
    );
  }

  const allPicked = picks.every((p) => p !== null);

  // Split the template at {n} placeholders. Even-indexed parts are
  // literal strings; odd-indexed are blank indices ("0", "1"...).
  const parts = fixture.template.split(/\{(\d+)\}/);

  return (
    <div className="flex flex-1 flex-col px-4 py-4">
      <div className="font-display text-[10px] font-medium uppercase tracking-rune-wide text-gr-gold">
        ◆ Le mot exact
      </div>
      <div className="mt-2 flex items-center gap-2 text-[11px] italic text-gr-vellum-dim">
        <Sigil name={fixture.who} size={20} />
        {fixture.intro}
      </div>

      {/* The quote with inline blanks — biggest visual on screen */}
      <div
        className="mt-3 mb-3 border-y border-gr-gold/30 px-3 py-6"
        style={{ background: "rgba(0,0,0,0.35)" }}
      >
        <div className="t-quote text-center text-2xl leading-snug text-gr-gold-bright">
          {parts.map((p, i) => {
            // Odd indices are blank refs; even are literal text segments.
            if (i % 2 === 0) return <span key={i}>{p}</span>;
            const idx = parseInt(p, 10);
            const v = picks[idx];
            const isActive = active === idx;
            return (
              <span
                key={i}
                onClick={() => setActive(idx)}
                style={{
                  display: "inline-block",
                  verticalAlign: "baseline",
                  minWidth: v ? undefined : 90,
                  padding: "0 8px",
                  margin: "0 2px",
                  borderBottom: `2px ${v ? "solid" : "dashed"} ${
                    isActive ? "#FFD66B" : v ? "#E9B949" : "#8C6418"
                  }`,
                  color: v ? "#FFD66B" : "transparent",
                  fontWeight: 900,
                  background: isActive
                    ? "rgba(255,214,107,0.1)"
                    : "transparent",
                  cursor: "pointer",
                  textTransform: "uppercase",
                }}
              >
                {v || "____"}
              </span>
            );
          })}
        </div>
      </div>

      {/* Pager — only renders for multi-blank fixtures */}
      {fixture.blanks.length > 1 && (
        <div className="mb-2 flex justify-center gap-1.5">
          {fixture.blanks.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              className="rounded-sharp px-3 py-1 font-display text-[10px] font-bold uppercase tracking-rune"
              style={{
                background:
                  active === i ? "rgba(255,214,107,0.15)" : "transparent",
                border: `1px solid ${active === i ? "#E9B949" : "rgba(233,185,73,0.2)"}`,
                color: picks[i]
                  ? "#FFD66B"
                  : active === i
                    ? "#FFD66B"
                    : "#8C7A4A",
              }}
            >
              {picks[i] ? "✓ " : ""}Trou {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Options for the active blank */}
      <div className="mb-2 text-[10.5px] uppercase tracking-rune text-gr-vellum-dim">
        L&apos;insulte exacte du trou {active + 1}&nbsp;:
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        {fixture.blanks[active].options.map((o) => {
          const sel = picks[active] === o;
          return (
            <button
              key={o}
              type="button"
              onClick={() => {
                // Update the pick
                setPicks((cur) =>
                  cur.map((x, i) => (i === active ? o : x))
                );
                // Auto-advance to the next empty blank, if any
                const nextEmpty = fixture.blanks.findIndex(
                  (_, i) => i !== active && !picks[i]
                );
                if (nextEmpty !== -1) {
                  setTimeout(() => setActive(nextEmpty), 180);
                }
              }}
              className="rounded-sharp px-2 py-3.5 text-center font-display text-sm font-bold transition"
              style={{
                background: sel
                  ? "rgba(255,214,107,0.18)"
                  : "rgba(232,215,166,0.04)",
                border: `1px solid ${sel ? "#FFD66B" : "rgba(233,185,73,0.18)"}`,
                color: sel ? "#FFD66B" : "#C4A867",
              }}
              aria-pressed={sel}
            >
              {o}
            </button>
          );
        })}
      </div>

      <div className="flex-1 min-h-2" />

      <Button
        variant="gold"
        fullWidth
        disabled={!allPicked}
        onClick={() => {
          // All picks must equal their corresponding answers.
          const ok = picks.every(
            (p, i) => p === fixture.blanks[i].answer
          );
          // Pass the "lecture" payload — the verdict drawer uses it to
          // show the full quote with answers highlighted on success.
          onAnswer(ok, {
            full: fixture.full,
            who: fixture.who,
          });
        }}
      >
        Sceller les mots
      </Button>
    </div>
  );
}
