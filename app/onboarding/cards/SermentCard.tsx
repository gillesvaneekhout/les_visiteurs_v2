/**
 * Card 4 — Le serment.
 *
 * Final card. Shows a wax seal + the chosen settings in summary.
 * The bottom CTA in OnboardingFlow.tsx is the actual swear-in
 * button — when tapped, it PATCHes the profile and routes to /.
 *
 * No store mutation here — just presentation of what we're about
 * to commit.
 */

"use client";

import { WaxSeal } from "@/components/ui/WaxSeal";
import { useOnboardingStore } from "@/lib/stores/onboarding-store";

const VOICE_LABEL = {
  jacquouille: "Jacquouille la Fripouille",
  godefroy: "Godefroy de Montmirail",
  mute: "Silence — point de voix",
} as const;

export function SermentCard() {
  const voicePref = useOnboardingStore((s) => s.voicePref);
  const rationHour = useOnboardingStore((s) => s.rationHour);

  return (
    <div className="mt-4 flex flex-col items-center gap-4 text-center">
      <WaxSeal size={72} color="gold">
        ⚜
      </WaxSeal>

      <h2 className="t-quote text-3xl uppercase leading-none text-gr-gold-bright">
        Le serment
        <br />
        de Montmirail
      </h2>

      <p className="px-2 text-sm leading-relaxed text-gr-vellum-3">
        « Je jure d&apos;apprendre par cœur les paroles des Visiteurs.
        Que trépasse si je faiblis ! »
      </p>

      {/* Recap of settings — gold-edge card. Reads like a sealed scroll. */}
      <div
        className="mt-2 w-full rounded-card border border-gr-gold/30 px-4 py-3 text-left"
        style={{
          background: "rgba(232,215,166,0.04)",
          boxShadow: "inset 0 0 0 1px rgba(233,185,73,0.08)",
        }}
      >
        <div className="font-display text-[10px] uppercase tracking-rune text-gr-vellum-dim">
          ◇ Tu acceptes
        </div>
        <Row label="La voix" value={VOICE_LABEL[voicePref]} />
        <Row
          label="L'heure"
          value={`${rationHour.toString().padStart(2, "0")}:00 chaque jour`}
        />
        <Row label="Le héraut" value="Activé (modifiable)" />
      </div>

      <p className="text-[10px] italic text-gr-vellum-dim/70">
        Tu peux tout changer dans les Réglages. Mais d&apos;abord —
        prête serment.
      </p>
    </div>
  );
}

/** Two-column key-value row inside the recap card. */
function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-2 flex items-baseline justify-between gap-3 border-t border-gr-gold/10 pt-2">
      <span className="text-xs text-gr-vellum-dim">{label}</span>
      <span className="text-sm font-bold text-gr-gold-bright">{value}</span>
    </div>
  );
}
