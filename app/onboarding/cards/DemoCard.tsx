/**
 * Card 2 — Mini cloze demo.
 *
 * Shows a single example cloze ("C'est un ___ qui puir la merdasse !")
 * with 4 options. The user picks one; correct/wrong are color-coded
 * but no score is kept — the goal is to teach the mechanic.
 *
 * The store records the demo choice (used to gate the bottom CTA so
 * users don't skip without engaging).
 *
 * Lifted from prototype's screen-onboarding.jsx → ClozeDemo.
 */

"use client";

import { useOnboardingStore } from "@/lib/stores/onboarding-store";

const CORRECT = "manant";

const OPTIONS = [
  { value: "manant", correct: true },
  { value: "félon", correct: false },
  { value: "goujat", correct: false },
  { value: "fripon", correct: false },
];

export function DemoCard() {
  const choice = useOnboardingStore((s) => s.demoChoice);
  const setDemoChoice = useOnboardingStore((s) => s.setDemoChoice);

  // Once they've picked, options lock — but they can still hit the
  // gold CTA to advance whether right or wrong.
  const locked = !!choice;

  return (
    <div className="mt-4 flex flex-col gap-2">
      <h2 className="t-quote text-3xl uppercase leading-none text-gr-gold-bright">
        Essaie pour voir,
        <br />
        gentil&nbsp;:
      </h2>
      <p className="mt-1 text-sm italic text-gr-vellum-3">
        Un mot manque. Trouve-le.
      </p>

      {/* The quote with the inline blank */}
      <div
        // Parchment-on-leather card. Echoes the session's cloze layout.
        className="mt-4 rounded-card border border-gr-gold/30 px-4 py-5 text-center"
        style={{
          background:
            "linear-gradient(180deg, rgba(40,28,17,0.85) 0%, rgba(20,16,11,0.85) 100%)",
          boxShadow: "inset 0 0 0 1px rgba(233,185,73,0.08)",
        }}
      >
        <div className="t-quote text-lg leading-tight text-gr-gold-bright">
          « C&apos;est un{" "}
          <span
            // The blank: dashed underline if empty, solid colored when filled.
            style={{
              display: "inline-block",
              minWidth: 90,
              padding: "0 8px",
              borderBottom: choice
                ? `2px solid ${choice === CORRECT ? "#9CAE3D" : "#C8392A"}`
                : "2px dashed #8C6418",
              color: choice
                ? choice === CORRECT
                  ? "#9CAE3D"
                  : "#C8392A"
                : "#FFD66B",
              fontWeight: choice ? 900 : 400,
            }}
          >
            {choice ?? "____"}
          </span>{" "}
          qui puir
          <br />
          la merdasse&nbsp;! »
        </div>
        <div className="mt-3 font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
          Godefroy → Jacquouille
        </div>
      </div>

      {/* Options 2x2 grid */}
      <div className="mt-3 grid grid-cols-2 gap-2">
        {OPTIONS.map((o) => {
          const picked = choice === o.value;
          const isWrong = picked && !o.correct;
          const isRight = picked && o.correct;
          return (
            <button
              key={o.value}
              type="button"
              onClick={() => !locked && setDemoChoice(o.value)}
              disabled={locked}
              className="rounded-sharp px-2 py-3 text-sm italic transition"
              style={{
                background: isRight
                  ? "rgba(156,174,61,0.18)"
                  : isWrong
                    ? "rgba(200,57,42,0.18)"
                    : "rgba(232,215,166,0.05)",
                border: `1px solid ${isRight ? "#9CAE3D" : isWrong ? "#C8392A" : "rgba(233,185,73,0.28)"}`,
                color: isRight ? "#C8E07A" : isWrong ? "#FFB39E" : "#E8D7A6",
                cursor: locked ? "default" : "pointer",
              }}
            >
              « {o.value} »
            </button>
          );
        })}
      </div>

      {/* Reaction copy after a pick — lifted verbatim from prototype */}
      {choice === CORRECT && (
        <div
          className="mt-3 rounded-sharp border px-3 py-2 text-center text-xs italic text-gr-moss-bright"
          style={{
            background: "rgba(156,174,61,0.1)",
            borderColor: "rgba(156,174,61,0.4)",
            color: "#C8E07A",
          }}
        >
          « Diiiiingueu&nbsp;! » — Jacquouille
        </div>
      )}
      {choice && choice !== CORRECT && (
        <div
          className="mt-3 rounded-sharp border px-3 py-2 text-center text-xs italic"
          style={{
            background: "rgba(200,57,42,0.1)",
            borderColor: "rgba(200,57,42,0.4)",
            color: "#FFB39E",
          }}
        >
          « Mortecouille… c&apos;était{" "}
          <b className="text-gr-gold-bright">manant</b>. » — Jacquouille
        </div>
      )}
    </div>
  );
}
