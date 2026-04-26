/**
 * /onboarding — 4-card flow (voice intro → cloze demo → ration time → serment).
 * Wave 0: placeholder. Wave 1 implements per
 * design_handoff_grimoire/prototype/screen-onboarding.jsx.
 */
export default function OnboardingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="t-rune text-xs tracking-rune text-gr-vellum-dim">
        Le serment
      </p>
      <h1 className="t-quote text-2xl text-gr-gold-bright">
        Initie-toi au grimoire
      </h1>
      <p className="text-sm text-gr-vellum-dim">
        Wave 1 — onboarding 4-card flow.
      </p>
    </main>
  );
}
