/**
 * Outro — end-of-session screen.
 *
 * Two states:
 *   - TENUE: hearts > 0. Wax-seal animation, "RATION TENUE", congrats line.
 *   - ROMPUE: hearts = 0. Same layout but red, "RATION ROMPUE", harsher line.
 *
 * The wax-seal "stamps in" with framer-motion: scales up from 0 to 1 with
 * a soft bounce, then a gentle pulse-glow loop.
 *
 * Share-to-group CTA is a stub for Wave 1b (toast). Wave 2 will wire it
 * to the @vercel/og share card endpoint.
 */

"use client";

import { motion } from "framer-motion";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useRationToday } from "@/lib/hooks/useRationToday";
import { useSessionSubmit } from "@/lib/hooks/useSessionSubmit";
import { useSessionStore } from "@/lib/stores/session-store";
import { playVoiceLine } from "@/lib/audio/player";
import { pickVoice } from "@/lib/seed/voice";

interface OutroProps {
  /** "tenue" = pass (hearts > 0); "rompue" = fail (hearts = 0). */
  outcome: "tenue" | "rompue";
}

export function Outro({ outcome }: OutroProps) {
  const router = useRouter();
  const submit = useSessionSubmit();
  // Read the same ration query SessionRunner used to start the session.
  // TanStack Query's cache means this is a hit, not a fresh network
  // call — the data was fetched (and cached) when the runner mounted.
  // Wave 1c-2a: Wave 1b hardcoded ration_id=1; the real backend rejects
  // anything that isn't a real row, so we plumb the actual ID here.
  const { data: ration } = useRationToday();

  // Pull the session state we need to summarize + submit.
  const total = useSessionStore((s) => s.total);
  const hearts = useSessionStore((s) => s.hearts);
  const results = useSessionStore((s) => s.results);
  const startedAt = useSessionStore((s) => s.startedAt);
  const reset = useSessionStore((s) => s.reset);

  const correct = results.filter((r) => r.correct).length;

  // ── Submit on mount, ONCE per outro instance ──
  // Strict-mode-safe via the empty-deps + a ref-style guard inside the
  // mutation hook (TanStack queues are idempotent on the same key).
  // We also guard on `ration` being defined — in the rare case the
  // outro renders before the cache has the ration (e.g. the user blew
  // through the session in <50ms), we'd post nothing and the server
  // would 400. Better to skip than to lie about ration_id.
  useEffect(() => {
    if (!ration) return;
    submit.mutate({
      ration_id: ration.ration_id,
      correct_count: correct,
      total_count: total,
      hearts_left: hearts,
      duration_ms: startedAt ? Date.now() - startedAt : 0,
      per_quote: results,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ration?.ration_id]);

  const isPass = outcome === "tenue";

  // ── Play a celebratory / consoling voice line on outro mount (Wave 4c) ──
  // Pick from the appropriate voice bank based on outcome. Until Gilles
  // records the voice clips, every line in voice.ts has audioUrl=undefined
  // and playVoiceLine no-ops — the screen still renders the same as
  // before. Once recorded, we get a tasteful end-of-session beat.
  //
  // Why on mount instead of synced to the wax-seal animation:
  //   - The seal plays a 0.4s spring; we want the audio to land roughly
  //     when the headline appears, which is the seal's tail. A small
  //     150ms timeout puts the clip in sync without Framer's onAnimation*
  //     plumbing.
  useEffect(() => {
    const line = pickVoice(
      isPass ? "session_end_good" : "session_end_meh"
    );
    const t = setTimeout(() => playVoiceLine(line), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main
      className="tx-night relative flex min-h-dvh flex-col items-center justify-center px-4 py-6 text-center"
    >
      {/* Wax-seal animation — scale-bounce + glow */}
      <motion.div
        // Initial: tiny + invisible, then pop into place.
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        // Spring with a small overshoot so it feels like a real stamp.
        transition={{ type: "spring", damping: 16, stiffness: 220 }}
        className="wax-seal mb-4"
        style={{
          width: 96,
          height: 96,
          fontSize: 36,
          // Override blood gradient with gold for "tenue"
          ...(isPass
            ? {
                background:
                  "radial-gradient(circle at 35% 30%, #FFD66B 0%, #B8841C 55%, #6E5210 100%)",
                color: "#1A130A",
              }
            : {}),
        }}
      >
        {isPass ? "♛" : "✕"}
      </motion.div>

      <motion.h1
        // Stagger after the seal lands.
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.4 }}
        className="t-quote text-3xl uppercase leading-none"
        style={{
          color: isPass ? "#FFD66B" : "#FFB39E",
        }}
      >
        {isPass ? (
          <>RATION<br />TENUE.</>
        ) : (
          <>RATION<br />ROMPUE.</>
        )}
      </motion.h1>

      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4, duration: 0.4 }}
        className="mt-3 max-w-[280px] text-sm leading-relaxed text-gr-vellum-3"
      >
        {isPass ? (
          <>
            « À demain. En chariotte et silence. »
            <br />
            <span className="text-[10.5px] text-gr-vellum-dim">
              — Godefroy
            </span>
          </>
        ) : (
          <>
            « Mortecouille… reprends-toi, gentil. »
            <br />
            <span className="text-[10.5px] text-gr-vellum-dim">
              — Jacquouille
            </span>
          </>
        )}
      </motion.p>

      {/* 3-cell stat row */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.4 }}
        className="mt-6 flex w-full max-w-md gap-2.5"
      >
        <Stat label="Réponses" value={`${correct}/${total}`} accent="#9CAE3D" />
        <Stat
          label="Cœurs restants"
          value={`${hearts}/3`}
          accent="#C8392A"
        />
        <Stat
          label="Durée"
          value={
            startedAt
              ? `${Math.max(1, Math.round((Date.now() - startedAt) / 1000))}s`
              : "—"
          }
          accent="#FFD66B"
        />
      </motion.div>

      <div className="mt-5 flex w-full max-w-md flex-col gap-2">
        <Button
          variant="gold"
          fullWidth
          onClick={() =>
            // Wave 2 wires the real @vercel/og share card.
            toast(
              "Partage au groupe — disponible en Wave 2, mon bon seigneur."
            )
          }
        >
          Partager au groupe
        </Button>
        <Button
          variant="ghost"
          fullWidth
          onClick={() => {
            reset();
            router.push("/");
          }}
        >
          Retour au tour de garde
        </Button>
      </div>
    </main>
  );
}

function Stat({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent: string;
}) {
  return (
    <div
      className="flex-1 rounded-sharp px-2 py-2.5"
      style={{
        background: "rgba(0,0,0,0.3)",
        border: "1px solid rgba(233,185,73,0.2)",
      }}
    >
      <div
        className="font-display text-base font-black"
        style={{ color: accent }}
      >
        {value}
      </div>
      <div className="mt-0.5 text-[9.5px] uppercase tracking-rune text-gr-vellum-dim">
        {label}
      </div>
    </div>
  );
}
