/**
 * OnboardingFlow — the 4-card animation host for /onboarding.
 *
 * Layout: phone-frame screen with progress dots at the top, current
 * card below, persistent bottom CTA. Mirrors the prototype's
 * screen-onboarding.jsx structure but typed and split.
 *
 * Each card reads from the onboarding-store and pushes its picks back.
 * The final SermentCard handles submission.
 */

"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useUpdateProfile } from "@/lib/hooks/useProfile";
import {
  ONBOARDING_CARDS,
  useOnboardingStore,
} from "@/lib/stores/onboarding-store";
import { VoiceCard } from "./cards/VoiceCard";
import { DemoCard } from "./cards/DemoCard";
import { RationCard } from "./cards/RationCard";
import { SermentCard } from "./cards/SermentCard";

export function OnboardingFlow() {
  const router = useRouter();
  const step = useOnboardingStore((s) => s.step);
  const next = useOnboardingStore((s) => s.next);
  const back = useOnboardingStore((s) => s.back);
  const reset = useOnboardingStore((s) => s.reset);
  const voicePref = useOnboardingStore((s) => s.voicePref);
  const rationHour = useOnboardingStore((s) => s.rationHour);
  const demoChoice = useOnboardingStore((s) => s.demoChoice);

  const updateProfile = useUpdateProfile();

  const isLast = step === ONBOARDING_CARDS.length - 1;

  // ── Per-card metadata (kicker + CTA label) ──
  // Kept in the parent so the bottom-CTA strip can show the right copy
  // without each card having to manage it.
  const meta = [
    { kicker: "I — LA VOIX", cta: "JE PRÊTE L'OREILLE →" },
    { kicker: "II — L'ÉPREUVE", cta: "BIEN JOUÉ →" },
    { kicker: "III — LA RATION", cta: "JE FIXE L'HEURE →" },
    { kicker: "IV — LE SERMENT", cta: "JE PRÊTE SERMENT" },
  ] as const;

  // ── CTA disabled rules per card ──
  // Card 1: voicePref always set (default jacquouille) → never disabled.
  // Card 2: must pick a demo answer before continuing (educational gate).
  // Card 3: rationHour always set (default 20) → never disabled.
  // Card 4: only enabled while no submit is pending.
  const ctaDisabled =
    (step === 1 && !demoChoice) || updateProfile.isPending;

  // ── Final submission: PATCH all collected values ──
  const submitSerment = async () => {
    try {
      await updateProfile.mutateAsync({
        voice_pref: voicePref,
        ration_hour: rationHour,
        has_onboarded: true,
      });
      // Toast + reset store so the user can re-onboard cleanly if needed.
      toast.success("Le serment est scellé. Bienvenue, gentil chevalier.");
      reset();
      // Soft client-side redirect — server-side gate on / will then let
      // them through (since has_onboarded is true).
      router.replace("/");
    } catch (e) {
      const msg =
        e instanceof Error ? e.message : "Le sceau s'est brisé. Réessaie.";
      toast.error(msg);
    }
  };

  // ── Top action: tap the gold CTA ──
  const handlePrimary = () => {
    if (isLast) {
      submitSerment();
    } else {
      next();
    }
  };

  // ── Render the active card ──
  let cardBody: React.ReactNode;
  if (step === 0) cardBody = <VoiceCard />;
  else if (step === 1) cardBody = <DemoCard />;
  else if (step === 2) cardBody = <RationCard />;
  else cardBody = <SermentCard />;

  return (
    <div
      // Full-screen phone-frame. tx-night = the candle-lit page background;
      // grain = subtle noise overlay (relies on grain::after, hence relative).
      className="tx-night grain relative flex min-h-dvh flex-col overflow-hidden"
    >
      {/* ── Top progress strip ── */}
      <div
        // Mirrors the prototype's chapter-mark dots at the top.
        className="flex items-center gap-1.5 px-5 pt-4 pb-2"
      >
        {ONBOARDING_CARDS.map((card, i) => (
          <div
            key={card}
            aria-label={
              i < step ? "complétée" : i === step ? "en cours" : "à venir"
            }
            // Dot turns from dim ribbon → bright gold gradient as user advances.
            style={{
              flex: 1,
              height: 3,
              borderRadius: 1.5,
              background:
                i <= step
                  ? "linear-gradient(90deg,#E9B949,#FFD66B)"
                  : "rgba(233,185,73,0.14)",
              boxShadow:
                i === step ? "0 0 8px rgba(255,214,107,0.45)" : "none",
              transition: "background 300ms",
            }}
          />
        ))}
        <div className="ml-2 font-display text-[10px] font-black tracking-rune text-gr-vellum-dim">
          {step + 1}/{ONBOARDING_CARDS.length}
        </div>
      </div>

      {/* ── Card body — scrollable ── */}
      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-5 pb-3 pt-2">
        <div className="t-rune text-[10px] font-black tracking-rune-wide text-gr-gold-deep">
          {meta[step].kicker}
        </div>
        {cardBody}
      </div>

      {/* ── Bottom CTA strip ── */}
      <div className="border-t border-gr-gold/10 bg-gr-coal/60 px-5 py-3 pb-6">
        <Button
          variant="gold"
          fullWidth
          onClick={handlePrimary}
          disabled={ctaDisabled}
        >
          {meta[step].cta}
        </Button>
        {step > 0 && (
          <button
            // Subtle link-style "back" — only after card 0.
            onClick={back}
            className="mx-auto mt-2 block bg-transparent text-[10px] uppercase tracking-rune text-gr-vellum-dim/60"
          >
            ← Retour
          </button>
        )}
      </div>
    </div>
  );
}
