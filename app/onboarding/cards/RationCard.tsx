/**
 * Card 3 — Set ration hour.
 *
 * Slider/picker between 6 and 23 (inclusive). The chosen hour goes
 * to profile.ration_hour and the daily push will fire at that local
 * hour.
 *
 * Default is 20 (8pm) — the prototype's default; about right for "after
 * dinner, before bed". User can drag to anywhere in 06–23.
 */

"use client";

import { useOnboardingStore } from "@/lib/stores/onboarding-store";

const MIN_HOUR = 6;
const MAX_HOUR = 23;

/** Format hour as "HH:00" — French speakers don't use AM/PM. */
function fmtHour(h: number): string {
  return `${h.toString().padStart(2, "0")}:00`;
}

export function RationCard() {
  const rationHour = useOnboardingStore((s) => s.rationHour);
  const setRationHour = useOnboardingStore((s) => s.setRationHour);

  return (
    <div className="mt-4 flex flex-col gap-2">
      <h2 className="t-quote text-3xl uppercase leading-none text-gr-gold-bright">
        À quelle heure
        <br />
        sonne le héraut&nbsp;?
      </h2>
      <p className="text-sm leading-relaxed text-gr-vellum-3">
        Une ration par jour, à heure fixe. Le héraut t&apos;envoie un
        rappel poli — tu peux le faire taire dans les Réglages.
      </p>

      {/* Big-display hour readout */}
      <div
        className="mt-6 rounded-card border border-gr-gold/30 py-6 text-center"
        style={{
          background:
            "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
          boxShadow:
            "inset 0 0 0 1px rgba(233,185,73,0.18), inset 0 0 20px rgba(0,0,0,0.5)",
        }}
      >
        <div className="font-display text-xs uppercase tracking-rune text-gr-vellum-dim">
          ◆ Heure de la ration
        </div>
        <div
          className="mt-2 font-display text-6xl font-black tabular-nums"
          style={{ color: "#FFD66B", letterSpacing: "-0.02em" }}
        >
          {fmtHour(rationHour)}
        </div>
        {/* Soft hint at what kind of person picks each hour */}
        <div className="mt-2 text-xs italic text-gr-vellum-dim">
          {rationHour <= 8
            ? "« Je suis Godefroy, et je me lève tôt. »"
            : rationHour >= 22
              ? "« La ration de minuit. Diiiiingueu. »"
              : "« Après le festin, avant la nuit. »"}
        </div>
      </div>

      {/* Slider — native range input, styled minimally */}
      <label className="mt-5 flex flex-col gap-2">
        <span className="sr-only">
          Choisis l&apos;heure de ta ration entre {MIN_HOUR}h et {MAX_HOUR}h
        </span>
        <input
          type="range"
          min={MIN_HOUR}
          max={MAX_HOUR}
          step={1}
          value={rationHour}
          onChange={(e) => setRationHour(parseInt(e.target.value, 10))}
          // Custom styling via Tailwind — gold thumb, gold-deep track.
          className="h-2 w-full appearance-none rounded-sharp bg-gr-leather accent-gr-gold"
          aria-label="Heure de la ration"
        />
        <div className="flex justify-between font-display text-[10px] uppercase tracking-rune text-gr-vellum-dim">
          <span>{MIN_HOUR}h</span>
          <span>{MAX_HOUR}h</span>
        </div>
      </label>
    </div>
  );
}
