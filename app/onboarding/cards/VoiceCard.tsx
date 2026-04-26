/**
 * Card 1 — Voice intro.
 *
 * Three radio choices: Jacquouille, Godefroy, Silence. The user's
 * pick goes into the onboarding store as voicePref and is later
 * PATCHed to profile.voice_pref.
 *
 * Each option shows the character's sigil + a sample line (lifted
 * from the voice bank) so the user can pick by vibe, not name.
 */

"use client";

import { Sigil } from "@/components/Sigil";
import { useOnboardingStore } from "@/lib/stores/onboarding-store";
import type { Profile } from "@/lib/api/types";
import type { CharacterKey } from "@/lib/seed/quotes";

interface Option {
  value: Profile["voice_pref"];
  label: string;
  /** Character whose sigil renders. null for "Silence". */
  who: CharacterKey | null;
  /** Sample one-liner so the user knows what they're picking. */
  sample: string;
  color: string;
}

const OPTIONS: Option[] = [
  {
    value: "jacquouille",
    label: "Jacquouille la Fripouille",
    who: "Jacquouille",
    sample: "« Diiiiingueu, t'as glairé à côté ! »",
    color: "#FF7A11",
  },
  {
    value: "godefroy",
    label: "Godefroy de Montmirail",
    who: "Godefroy",
    sample: "« Bel exploit, gentil chevalier. »",
    color: "#7458E8",
  },
  {
    value: "mute",
    label: "Silence — point de voix",
    who: null,
    sample: "« … »",
    color: "#8C7A4A",
  },
];

export function VoiceCard() {
  const voicePref = useOnboardingStore((s) => s.voicePref);
  const setVoicePref = useOnboardingStore((s) => s.setVoicePref);

  return (
    <div className="mt-4 flex flex-col gap-3">
      <h2 className="t-quote text-3xl uppercase leading-none text-gr-gold-bright">
        Qui te juge<br />
        à chaque salve&nbsp;?
      </h2>
      <p className="text-sm leading-relaxed text-gr-vellum-3">
        Choisis qui parle dans ton oreille pendant la ration. Tu peux
        toujours changer d&apos;avis dans les Réglages.
      </p>

      {/* Radio group — fieldset for accessibility */}
      <fieldset className="mt-4 flex flex-col gap-2">
        <legend className="sr-only">Préférence de voix</legend>
        {OPTIONS.map((opt) => {
          const selected = voicePref === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={selected}
              // Tap selects, no auto-advance — user must press the gold CTA.
              onClick={() => setVoicePref(opt.value)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                padding: "12px 14px",
                borderRadius: 4,
                background: selected
                  ? `linear-gradient(135deg, ${opt.color}33, ${opt.color}11)`
                  : "rgba(232,215,166,0.05)",
                border: `1px solid ${selected ? opt.color + "AA" : "rgba(233,185,73,0.22)"}`,
                cursor: "pointer",
                textAlign: "left",
                transition: "all 200ms",
              }}
            >
              {opt.who ? (
                <Sigil name={opt.who} size={36} ring />
              ) : (
                <div
                  // Mute option — show a struck-through sound icon instead.
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: "50%",
                    border: "1px dashed rgba(140,122,74,0.6)",
                    display: "grid",
                    placeItems: "center",
                    color: "#8C7A4A",
                    fontSize: 16,
                  }}
                >
                  ◌
                </div>
              )}
              <div style={{ flex: 1, minWidth: 0 }}>
                <div
                  className="font-display text-[10px] font-bold uppercase tracking-rune"
                  style={{ color: opt.color }}
                >
                  {opt.label}
                </div>
                <div className="t-quote mt-0.5 truncate text-sm italic text-gr-gold-bright">
                  {opt.sample}
                </div>
              </div>
              {/* Selected check */}
              {selected && (
                <div className="text-gr-gold-bright" aria-hidden>
                  ✓
                </div>
              )}
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
