/**
 * /login — magic-link auth landing.
 * Wave 0: placeholder. Wave 1 wires Supabase OTP send + redirect.
 */
export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <p className="t-rune text-xs tracking-rune text-gr-vellum-dim">
        Sceller ton retour
      </p>
      <h1 className="t-quote text-2xl text-gr-gold-bright">
        Présente ton sceau, mon bon seigneur
      </h1>
      <p className="text-sm text-gr-vellum-dim">
        Wave 1 — magic-link auth via Supabase. Pas encore implémenté.
      </p>
    </main>
  );
}
