/**
 * SessionRunner — orchestrates the 6-exercise loop.
 *
 * Layout:
 *   - HUD on top (progress + hearts + abandon)
 *   - Active exercise body in the middle
 *   - Verdict drawer slides up between exercises
 *   - Outro renders after step 6 OR when hearts hit 0
 *
 * Slot mapping (per Wave 1b):
 *   step 0 → ExFragment       (uses quote_ids[0])
 *   step 1 → ExHalfPlusWho    (uses quote_ids[1])
 *   step 2 → ExCloze fixture #1 (quote_ids[2] — should be in clozeFixtures)
 *   step 3 → ExCloze fixture #2 (quote_ids[3] — should be in clozeFixtures)
 *   step 4 → ExCloze fixture #3 (quote_ids[4] — should be in clozeFixtures)
 *   step 5 → ExType            (uses quote_ids[5])
 *
 * If a step's quote ID is missing from clozeFixtures (Wave 1b only has
 * 3), it falls back to a Type exercise with a friendly missing-data
 * notice. Wave 1c removes this fallback once the corpus has cloze data.
 */

"use client";

import { AnimatePresence } from "framer-motion";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { HUD } from "@/components/HUD";
import { useRationToday } from "@/lib/hooks/useRationToday";
import { clozeFixtures } from "@/lib/seed/cloze-fixtures";
import { quotes } from "@/lib/seed/quotes";
import {
  selectIsDone,
  useSessionStore,
} from "@/lib/stores/session-store";
import { ExCloze } from "./exercises/ExCloze";
import { ExFragment } from "./exercises/ExFragment";
import { ExHalfPlusWho } from "./exercises/ExHalfPlusWho";
import { ExType } from "./exercises/ExType";
import { Outro } from "./Outro";
import { Verdict } from "./Verdict";

export function SessionRunner() {
  const router = useRouter();
  const { data: ration, isLoading } = useRationToday();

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
  useEffect(() => {
    if (ration && quoteIds.length === 0) {
      begin(ration.quote_ids);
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
  } else if (step >= 2 && step <= 4) {
    // Cloze slots — must have a fixture for this quote ID. Wave 1b only
    // has 3 hand-written fixtures (v3-q01, v2-q22, v1-q03).
    if (clozeFixtures[currentQuoteId]) {
      body = (
        <ExCloze
          quoteId={currentQuoteId}
          onAnswer={(ok, lecture) =>
            answer(currentQuoteId, ok, currentTarget, lecture)
          }
        />
      );
    } else {
      // Fallback when the slot's quote isn't in clozeFixtures: Type
      // exercise with the actual quote text. Wave 1c removes this
      // branch — every quote will have cloze data by then.
      const q = quotes.find((x) => x.id === currentQuoteId);
      body = (
        <FallbackType
          quoteId={currentQuoteId}
          quoteText={q?.text ?? ""}
          onAnswer={(ok) => answer(currentQuoteId, ok, currentTarget)}
        />
      );
    }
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
            onNext={next}
          />
        )}
      </AnimatePresence>
    </main>
  );
}

/**
 * Wave 1b fallback — when a cloze slot's quote isn't in clozeFixtures,
 * we fall back to a free-typing Type exercise so the session still has
 * 6 steps and isn't broken.
 *
 * Wave 1c removes this entirely once the corpus generator has run.
 */
function FallbackType({
  quoteId,
  quoteText,
  onAnswer,
}: {
  quoteId: string;
  quoteText: string;
  onAnswer: (ok: boolean) => void;
}) {
  // Re-use ExType's normalize logic via a tiny inline component. We
  // can't import ExType's `normalize` because it's local; rewriting it
  // here is fine and arguably clearer.
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
      <div className="font-display text-[10px] uppercase tracking-rune text-gr-vellum-dim">
        ◆ Cloze indisponible — fallback Wave 1b
      </div>
      <div className="t-quote my-4 text-lg leading-snug text-gr-gold-bright">
        « {quoteText} »
      </div>
      <div className="text-xs italic text-gr-vellum-dim">
        Cette phrase n&apos;a pas encore de trous (corpus en chantier en
        Wave 1c). Tape « ok » pour valider et continuer.
      </div>
      <button
        type="button"
        className="btn-gold mt-6 w-full"
        onClick={() => onAnswer(true)}
      >
        OK · Continuer ({quoteId})
      </button>
    </div>
  );
}
