/**
 * SessionRunner — orchestrates the 6-exercise loop.
 *
 * Layout:
 *   - HUD on top (progress + hearts + abandon)
 *   - Active exercise body in the middle
 *   - Verdict drawer slides up between exercises
 *   - Outro renders after step 6 OR when hearts hit 0
 *
 * Slot mapping:
 *   step 0 → ExFragment       (uses quote_ids[0])
 *   step 1 → ExHalfPlusWho    (uses quote_ids[1])
 *   step 2 → ExCloze          (quote_ids[2])
 *   step 3 → ExCloze          (quote_ids[3])
 *   step 4 → ExCloze          (quote_ids[4])
 *   step 5 → ExType           (uses quote_ids[5])
 *
 * Wave 1c-2a: full cloze corpus is live (`lib/seed/cloze-data.ts` covers
 * all 41 quotes), so the Wave 1b FallbackType branch was removed —
 * every cloze slot now resolves to an ExCloze render unambiguously.
 */

"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HUD } from "@/components/HUD";
import { useRationToday } from "@/lib/hooks/useRationToday";
import { quotes } from "@/lib/seed/quotes";
import {
  getIntrusExercise,
  isCharabiaCandidate,
  reorderForCharabiaSlot,
  reorderForFragmentSlot,
} from "@/lib/session/exercise-data";
import {
  selectIsDone,
  useSessionStore,
} from "@/lib/stores/session-store";
import { useVoicePrefSync } from "@/lib/audio/useVoicePrefSync";
import { ExCharabia } from "./exercises/ExCharabia";
import { ExCloze } from "./exercises/ExCloze";
import { ExFragment } from "./exercises/ExFragment";
import { ExHalfPlusWho } from "./exercises/ExHalfPlusWho";
import { ExIntrus } from "./exercises/ExIntrus";
import { ExType } from "./exercises/ExType";
import { Outro } from "./Outro";
import { Verdict } from "./Verdict";

export function SessionRunner() {
  const router = useRouter();
  const { data: ration, isLoading } = useRationToday();

  // Wave 4c: keep the audio player's voice_pref aligned with the
  // user's profile. Mounted here at the top of the session shell so
  // every audio call inside the loop (Verdict drawer, ExFragment
  // listen button, Outro voice line) honours the setting.
  useVoicePrefSync();

  // Pull the entire session state — small, doesn't matter to memo here.
  const begin = useSessionStore((s) => s.begin);
  const reset = useSessionStore((s) => s.reset);
  const answer = useSessionStore((s) => s.answer);
  const next = useSessionStore((s) => s.next);
  const step = useSessionStore((s) => s.step);
  const total = useSessionStore((s) => s.total);
  const hearts = useSessionStore((s) => s.hearts);
  const verdict = useSessionStore((s) => s.verdict);
  const quoteIds = useSessionStore((s) => s.quoteIds);
  const isDone = useSessionStore(selectIsDone);

  // ── Initialise the session when the ration arrives ──
  // Two reorders chained:
  //   1. reorderForFragmentSlot — pins an iconic quote at slot 0
  //      (otherwise Fragment degenerates to a Ctrl-F scan).
  //   2. reorderForCharabiaSlot — pins a charabia-friendly quote at
  //      slot 3 when possible (otherwise that slot falls back to
  //      ExCloze, which is acceptable but loses the vocab-game variety).
  //
  // Order matters — Fragment-reorder runs first because its constraint
  // is stricter (must be iconic). Charabia-reorder respects slot 0.
  useEffect(() => {
    if (ration && quoteIds.length === 0) {
      const fragmentOrdered = reorderForFragmentSlot(ration.quote_ids);
      const charabiaOrdered = reorderForCharabiaSlot(fragmentOrdered);
      begin(charabiaOrdered);
    }
  }, [ration, quoteIds.length, begin]);

  // ── Hard-stop on heart depletion: jump straight to outro ──
  // The store's "step >= total" check below handles the natural end-of-
  // session, but if hearts hit 0 mid-run we want to bail early.
  const ranOutOfHearts = hearts === 0;

  // ── Loading guard ──
  if (isLoading || !ration || quoteIds.length === 0) {
    return (
      <main className="tx-night flex min-h-dvh items-center justify-center">
        <div className="text-sm italic text-gr-vellum-dim">
          On allume la chandelle de la ration…
        </div>
      </main>
    );
  }

  // ── End-of-session: render the outro ──
  if (isDone || ranOutOfHearts) {
    return <Outro outcome={hearts > 0 ? "tenue" : "rompue"} />;
  }

  // ── Quit dialog — confirm before bailing ──
  const handleQuit = () => {
    const ok = window.confirm(
      "Lever le camp avant la fin ? Tu perds la ration du jour."
    );
    if (ok) {
      reset();
      router.push("/");
    }
  };

  // ── Render the active exercise based on step index ──
  const currentQuoteId = quoteIds[step];
  // Look up the source quote text for the current step. Used as the
  // verdict drawer's "◆ La parole exacte" target when the user misses
  // a non-cloze exercise (Fragment / HalfPlusWho / Type). Cloze passes
  // its own `lecture.full` instead, which has the answer interpolated.
  const currentTarget =
    quotes.find((q) => q.id === currentQuoteId)?.text ?? "";

  let body: React.ReactNode;
  if (step === 0) {
    // Fragment slot — pass quoteId so onAnswer can compare correctly.
    body = (
      <ExFragment
        quoteId={currentQuoteId}
        onAnswer={(ok) => answer(currentQuoteId, ok, currentTarget)}
      />
    );
  } else if (step === 1) {
    body = (
      <ExHalfPlusWho
        quoteId={currentQuoteId}
        onAnswer={(ok) => answer(currentQuoteId, ok, currentTarget)}
      />
    );
  } else if (step === 3 && isCharabiaCandidate(currentQuoteId)) {
    // Wave 6b: slot 3 prefers ExCharabia ("que veut dire ce mot ?")
    // when the active quote's iconic word has a charabia definition.
    // The reorder helper biases the ration toward putting a
    // charabia-friendly quote here, but we still gate-check at render
    // time because (a) reorder may bail when no candidate exists, and
    // (b) defensive against any future ration shape.
    body = (
      <ExCharabia
        quoteId={currentQuoteId}
        onAnswer={(ok) => answer(currentQuoteId, ok, currentTarget)}
      />
    );
  } else if (step === 4 && getIntrusExercise(ration.ration_id) !== null) {
    // Wave 6c: slot 4 is L'Intrus when at least one puzzle exists in
    // the catalogue. Unlike all other slots, Intrus is NOT
    // quote-driven — the puzzle is its own unit, picked
    // deterministically from ration_id. The slot-4 quoteId from the
    // ration is intentionally unused by this exercise (it's still
    // recorded for stats — we use the slot quoteId as the `target`
    // sent to answer() so per-quote progress tracking continues to
    // work, even though the player never saw that quote in this
    // slot).
    //
    // The 2nd onAnswer arg carries { theme, explanation } from the
    // exercise. We fold it into a VerdictLecture with an `intrus`
    // field so the verdict drawer's Intrus reveal panel can render —
    // theme + explanation shown on BOTH success and miss because the
    // player needs the "ah-ha" either way.
    body = (
      <ExIntrus
        rationId={ration.ration_id}
        onAnswer={(ok, payload) =>
          answer(currentQuoteId, ok, "", {
            full: "",
            who: "",
            intrus: payload,
          })
        }
      />
    );
  } else if (step >= 2 && step <= 4) {
    // Cloze slots — every quote in the corpus has a cloze entry now,
    // so we render ExCloze unconditionally for slots 2 and 4 (slot 3
    // falls through to here when no charabia entry exists for that
    // quote). ExCloze itself still shows a friendly "indisponible"
    // sliver if a quote ID is somehow missing.
    body = (
      <ExCloze
        quoteId={currentQuoteId}
        onAnswer={(ok, lecture) =>
          answer(currentQuoteId, ok, currentTarget, lecture)
        }
      />
    );
  } else {
    // step === 5 → Type
    body = (
      <ExType
        quoteId={currentQuoteId}
        onAnswer={(ok) => answer(currentQuoteId, ok, currentTarget)}
      />
    );
  }

  return (
    <main
      className="tx-night grain relative flex min-h-dvh flex-col overflow-hidden"
      // The verdict drawer absolutely-positions inside this container —
      // we need overflow-hidden so it can't push the layout around.
    >
      <HUD step={step + 1} total={total} hearts={hearts} onQuit={handleQuit} />

      {/*
        Render the active exercise. Keying on step forces React to mount
        a fresh component when we advance — clears local state inside
        each exercise (selected option, typed input, etc.) without us
        having to thread a "reset" prop through every exercise.
      */}
      <div key={step} className="flex flex-1 flex-col">
        {body}
      </div>

      {/* Verdict drawer — only when there's a pending verdict */}
      <AnimatePresence>
        {verdict && (
          <Verdict
            ok={verdict.ok}
            target={verdict.target}
            lecture={verdict.lecture}
            // Pass the current quote so Verdict can autoplay the
            // original-film clip on success (Wave 4c). Wave 1b kept
            // this implicit; Wave 4c needs the explicit ID to look up
            // audio-urls. Falls back to no-audio when not provided.
            quoteId={currentQuoteId}
            onNext={next}
          />
        )}
      </AnimatePresence>
    </main>
  );
}
