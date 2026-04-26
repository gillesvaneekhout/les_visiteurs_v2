/**
 * /session — daily ration, 6-exercise loop.
 * Wave 0: placeholder. Wave 1 builds the full loop:
 *   ExFragment → ExHalfPlusWho → ExCloze ×3 → ExType
 *   + verdict drawer + outro
 * Per design_handoff_grimoire/prototype/screen-session.jsx (the most
 * complex screen — 558 lines).
 */
export default function SessionPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="t-rune text-xs tracking-rune text-gr-vellum-dim">
        La ration
      </p>
      <h1 className="t-quote text-2xl text-gr-gold-bright">
        Six épreuves t'attendent
      </h1>
      <p className="text-sm text-gr-vellum-dim">
        Wave 1 — session loop (Fragment, Half+Who, Cloze ×3, Type).
      </p>
    </main>
  );
}
