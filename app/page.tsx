/**
 * Wave 0 placeholder — replaced in Wave 1 by the real solo home
 * (per design_handoff_grimoire/prototype/screen-solo.jsx).
 *
 * Kept on-brand even at this stage so `npm run dev` shows the right
 * vibe instead of a generic Next.js splash.
 */
export default function Home() {
  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-8 px-6 text-center">
      <div className="wax-seal" aria-hidden>
        ⚜
      </div>

      <div className="space-y-2">
        <p className="t-rune text-xs tracking-rune text-gr-vellum-dim">
          Le Grimoire
        </p>
        <h1 className="t-quote text-3xl text-gr-gold-bright">
          de Montmirail
        </h1>
        <p className="text-sm italic text-gr-vellum-dim">
          Apprends Les Visiteurs par cœur, mortecouille.
        </p>
      </div>

      <div className="rounded-card gold-edge bg-gr-leather/40 px-4 py-3 text-xs text-gr-vellum-dim">
        Phase 0 · Échafaudage. Reviens plus tard, mon bon seigneur.
      </div>
    </main>
  );
}
