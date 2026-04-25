/**
 * /settings — notifs, voice pref, ration hour, leave compagnie, version.
 * Wave 0: placeholder. Wave 1 implements per
 * design_handoff_grimoire/prototype/screen-flows.jsx → Settings.
 */
export default function SettingsPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="t-rune text-xs tracking-rune text-gr-vellum-dim">
        Le héraut
      </p>
      <h1 className="t-quote text-2xl text-gr-gold-bright">
        Réglages du grimoire
      </h1>
      <p className="text-sm text-gr-vellum-dim">
        Wave 1 — notifs, voix, heure de ration, lever le camp.
      </p>
    </main>
  );
}
