/**
 * SoloHome — the empty-compagnie home screen.
 *
 * Layout from prototype/screen-solo.jsx:
 *   - HUD (streak / xp / rank / mastered) [Wave 2: real numbers]
 *   - Salutation + "SEUL" chip
 *   - Week strip (7 days, only today highlighted)
 *   - Hero ration card (clickable → /session)
 *   - Empty-compagnie block (5 dotted seats + 2 CTAs)
 *   - 3-bullet "what you unlock" hint
 *
 * Wave 1b uses our stubbed useRationToday() and a fake profile. Wave
 * 2 will wire real numbers + compagnie state.
 */

"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { useProfile } from "@/lib/hooks/useProfile";
import { useRationToday } from "@/lib/hooks/useRationToday";
import { useRegenerateRation } from "@/lib/hooks/useRegenerateRation";
import { ranks } from "@/lib/seed/quotes";
import { LeaderboardWidget } from "@/components/home/LeaderboardWidget";

export function SoloHome() {
  const router = useRouter();

  // ── Onboarding gate (client-side for Wave 1b) ──
  // useProfile is stubbed; if has_onboarded is false we kick over to
  // /onboarding. This will become a server-side check in Wave 1c.
  const { data: profile, isLoading: profileLoading } = useProfile();
  useEffect(() => {
    if (!profileLoading && profile && !profile.has_onboarded) {
      router.replace("/onboarding");
    }
  }, [profile, profileLoading, router]);

  // ── Today's ration (stubbed) ──
  const { data: ration, isLoading: rationLoading } = useRationToday();
  // Wave 7d: lets the player tirer une nouvelle ration on demand.
  // Same date, same ration_id, fresh quote_ids in-place. Streak/XP
  // unaffected since the FIRST session of the day is what counts.
  const regenerate = useRegenerateRation();

  // ── Loading state — sliver of UI to avoid the flash of empty page ──
  if (profileLoading || rationLoading) {
    return <HomeSkeleton />;
  }

  // ── If we're about to redirect to onboarding, render nothing ──
  if (profile && !profile.has_onboarded) {
    return null;
  }

  // ── Mock day strip — Wave 2 wires real streak data ──
  const today = new Date().getDay(); // 0=Sun, ..., 6=Sat
  const days = ["D", "L", "M", "M", "J", "V", "S"];
  // Show 7 dots, today highlighted; mark prior days as either done (toy
  // value) or absent. Wave 2 reads from the streaks table.
  const week = days.map((d, i) => ({
    label: d,
    today: i === today,
    done: false, // Stub — no real streak data yet
  }));

  // ── Pèlerin solitaire is the starting rank ──
  const rank = ranks[0];

  return (
    <main
      // Phone-frame layout. tx-night for atmosphere; grain overlay relies
      // on grain::after which needs `relative`.
      className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden"
    >
      {/* ── Brand bar ──
        Tiny "LE GRIMOIRE" wordmark on home so users coming back from
        deep pages (compagnie/new, compagnie/join, settings) immediately
        know they've landed back on the homepage. The HUD below has
        streak/xp/rank/settings but no app-name signal — addressed here.
      */}
      <div
        className="flex items-center justify-center border-b border-gr-gold/10 bg-gr-coal px-4 py-1.5"
        aria-hidden
      >
        <span className="font-display text-[10px] font-black uppercase tracking-rune-wide text-gr-vellum-dim">
          ⚜ Le Grimoire
        </span>
      </div>

      {/* ── Top HUD strip — Wave 2 wires real numbers ── */}
      <header className="flex items-center justify-between border-b border-gr-gold/20 bg-gradient-to-b from-gr-ink-2 to-gr-coal px-4 py-2">
        <div className="flex items-center gap-3 text-gr-gold">
          {/* Candle / streak */}
          <div className="flex items-center gap-1">
            <span className="text-xs">🕯</span>
            <span className="font-display text-base font-black">1</span>
          </div>
          <div className="flex items-center gap-1 text-gr-gold-bright">
            <span className="text-xs">⚡</span>
            <span className="font-display text-base font-black">120</span>
          </div>
        </div>
        <div
          className="font-display text-xs font-black uppercase tracking-rune"
          style={{ color: rank.color, textShadow: "0 0 8px rgba(233,185,73,0.3)" }}
        >
          {rank.name}
        </div>
        <Link
          // Settings is the gear icon top-right.
          href="/settings"
          aria-label="Réglages"
          className="flex h-7 w-7 items-center justify-center text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ⚙
        </Link>
      </header>

      {/* ── Scrollable body ── */}
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-6 pt-4">
        {/* Salutation row */}
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="font-display text-[11px] uppercase tracking-rune-wide text-gr-vellum-dim">
              Jour 1 · Pèlerin solitaire
            </div>
            <div className="t-quote mt-1 text-2xl uppercase leading-none text-gr-gold-bright">
              Salut, gentil.
            </div>
          </div>
          <button
            // SEUL chip — opens compagnie picker (placeholder for Wave 2).
            type="button"
            onClick={() =>
              toast(
                "Pas encore de compagnie. Reviens en Wave 2, ribaud."
              )
            }
            className="flex items-center gap-1 rounded-full border border-dashed border-gr-gold-deep/60 bg-gr-vellum/5 px-3 py-1 font-display text-[10px] font-bold uppercase tracking-rune text-gr-vellum-dim"
          >
            <span>⌖</span> SEUL ▾
          </button>
        </div>

        {/* Week strip */}
        <div className="mb-5 flex gap-1.5">
          {week.map((d, i) => (
            <div
              key={i}
              // Day cell — today is gold-glow, others are dim.
              className="relative grid h-9 flex-1 place-items-center rounded-sharp border font-display text-xs font-black tracking-wide"
              style={{
                borderColor: d.today
                  ? "#FFD66B"
                  : "rgba(233,185,73,0.18)",
                background: d.done
                  ? "linear-gradient(180deg, #5C4118 0%, #3A2811 100%)"
                  : d.today
                    ? "rgba(255,214,107,0.08)"
                    : "rgba(232,215,166,0.03)",
                color: d.today
                  ? "#FFD66B"
                  : d.done
                    ? "#FFD66B"
                    : "#5C4F2E",
                boxShadow: d.today
                  ? "inset 0 0 16px rgba(255,214,107,0.2)"
                  : "none",
              }}
            >
              {d.label}
            </div>
          ))}
        </div>

        {/* Leaderboard widget — Wave 7f. SoloHome means user has no
            compagnie, so this renders the "join a compagnie" CTA
            variant. Layout slot kept identical to CompagnieHome so
            switching between solo and compagnie states feels
            consistent. */}
        <LeaderboardWidget compagnieId={null} userId={profile?.id} />

        {/*
          ── Hero ration card ──
          Wave 7e (post-Gilles feedback): unified one-button flow.
          Starting a ration and "tirer une nouvelle ration" are the
          same intent — tell me to play. The button now does the
          right thing automatically:
            - already_completed=false → navigate, use today's ration
            - already_completed=true  → regenerate fresh quote_ids in
              the background (mutation primes the ration cache so
              /session reads the new content), then navigate.
          One CTA, smart behaviour. Streak still credits only the
          first session of the day (server-side in streaks.ts), so
          replays are pure variety / mastery practice.
        */}
        <div
          className="relative mb-4 rounded-phone border border-gr-gold-deep p-4"
          style={{
            background:
              "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
            boxShadow:
              "inset 0 0 0 1px rgba(233,185,73,0.18), inset 0 0 30px rgba(0,0,0,0.5), 0 4px 12px rgba(0,0,0,0.4)",
          }}
        >
          <div className="absolute right-3 top-2 font-display text-[9px] font-bold uppercase tracking-rune text-gr-gold-deep">
            ◇ I ◇
          </div>
          <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            La ration du jour
          </div>
          <div className="t-quote mt-1 text-2xl uppercase leading-none text-gr-gold-bright">
            {ration?.theme ?? "Initiation"}
          </div>
          <div className="mt-2 text-sm text-gr-vellum-3">
            6 phrases · ~3 min
          </div>
          {/* 5-segment progress bar — empty for fresh ration */}
          <div className="mt-3 mb-3 flex gap-1">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-1 flex-1 rounded-sharp"
                style={{
                  background:
                    i === 0
                      ? "linear-gradient(90deg,#FFD66B,#E9B949)"
                      : "rgba(232,215,166,0.12)",
                }}
              />
            ))}
          </div>
          <Button
            variant="gold"
            fullWidth
            disabled={regenerate.isPending}
            onClick={async () => {
              // Already played today → regenerate before navigating.
              // mutateAsync waits for the response so the home cache
              // is primed with fresh quote_ids by the time /session
              // mounts and reads useRationToday.
              if (ration?.already_completed) {
                try {
                  await regenerate.mutateAsync();
                } catch {
                  // Toast already fired in the mutation's onError;
                  // bail rather than navigate to a stale ration.
                  return;
                }
              }
              router.push("/session");
            }}
          >
            {regenerate.isPending
              ? "Tirage en cours…"
              : ration?.already_completed
                ? "⚔ NOUVELLE RATION"
                : "⚔ DÉGAINER LA RATION"}
          </Button>
        </div>

        {/*
          Le Grimoire entry — secondary CTA below the daily ration.
          Lets the user browse all the corpus content (citations,
          vocabulaire, anachronismes) at any time, outside the daily
          loop. Issue #11 + Gilles' "all the new games can only be
          found in the rations" feedback.
        */}
        <Link
          href="/grimoire"
          className="mb-5 block rounded-card border border-gr-gold/25 bg-gr-coal/40 px-4 py-3 transition hover:border-gr-gold-bright"
        >
          <div className="flex items-center justify-between">
            <div>
              <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
                ◆ Le Grimoire
              </div>
              <div className="mt-0.5 font-display text-[15px] font-bold text-gr-vellum">
                Bibliothèque
              </div>
              <div className="mt-0.5 text-[11px] italic leading-snug text-gr-vellum-dim">
                Toutes les répliques, tout le vocabulaire — à parcourir.
              </div>
            </div>
            <span className="text-2xl text-gr-gold/60">⚜</span>
          </div>
        </Link>

        {/* ── Empty compagnie block ── */}
        <div className="mb-2 font-display text-[11px] uppercase tracking-rune-wide text-gr-vellum-dim">
          ◆ La Compagnie
        </div>
        <div
          className="relative mb-5 overflow-hidden rounded-phone border border-dashed border-gr-gold/30 px-5 py-5"
          style={{
            background:
              "radial-gradient(ellipse at 50% 0%, rgba(116,88,232,0.12) 0%, transparent 60%), linear-gradient(180deg, rgba(40,28,17,0.6) 0%, rgba(20,16,11,0.6) 100%)",
          }}
        >
          {/* 5 dotted empty seats — silhouettes around an imaginary fire */}
          <div className="mb-3 flex justify-center gap-3 opacity-50">
            {[0, 1, 2, 3, 4].map((i) => (
              <EmptySeat key={i} />
            ))}
          </div>
          <div className="t-quote text-balance text-center text-lg italic leading-snug text-gr-gold-bright">
            « Pas de compagnie&nbsp;? Pas de honte. Mais c&apos;est moins
            drôle seul. »
          </div>
          <div className="mt-2 text-center font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            — Jacquouille, probablement
          </div>

          <div className="mt-4 flex gap-2">
            {/* Wave 2b: these route to the real flows now. */}
            <Link href="/compagnie/new" className="block flex-1">
              <Button type="button" variant="gold" fullWidth>
                ⚜ SCELLER
              </Button>
            </Link>
            <Link href="/compagnie/join" className="block flex-1">
              <Button type="button" variant="ghost" fullWidth>
                ⚔ REJOINDRE
              </Button>
            </Link>
          </div>
        </div>

        {/* ── 3-bullet "what you unlock by joining" ── */}
        <div
          className="rounded-card border px-3 py-3"
          style={{
            background: "rgba(232,215,166,0.025)",
            borderColor: "rgba(233,185,73,0.1)",
          }}
        >
          <div className="mb-2 font-display text-[9.5px] font-black uppercase tracking-rune-wide text-gr-gold-deep">
            ◇ EN BANDE, TU DÉBLOQUES
          </div>
          {[
            {
              icon: "⚔",
              title: "Tournois de midi",
              sub: "5 manches en duel contre tes potes",
            },
            {
              icon: "🩸",
              title: "Lanterne rouge",
              sub: "Le dernier du jour se fait chambrer",
            },
            {
              icon: "♛",
              title: "Tableau d'honneur",
              sub: "Rang affiché — Pèlerin → Seigneur",
            },
          ].map((row) => (
            <div
              key={row.title}
              className="flex items-start gap-2.5 py-1"
            >
              <div className="w-[18px] text-center font-display text-base font-black text-gr-vellum-3">
                {row.icon}
              </div>
              <div className="flex-1">
                <div className="font-display text-xs font-bold text-gr-vellum">
                  {row.title}
                </div>
                <div className="text-xs text-gr-vellum-dim">
                  {row.sub}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

/**
 * One dotted-outline silhouette for the empty compagnie block.
 * Head circle + body capsule, both dashed gold-border.
 */
function EmptySeat() {
  return (
    <div className="relative h-9 w-7" aria-hidden>
      <div
        className="absolute left-1.5 top-0 h-3.5 w-3.5 rounded-full border border-dashed"
        style={{ borderColor: "rgba(233,185,73,0.5)", borderWidth: 1.5 }}
      />
      <div
        className="absolute bottom-0 left-0.5 h-4 w-6 border border-dashed"
        style={{
          borderColor: "rgba(233,185,73,0.5)",
          borderWidth: 1.5,
          borderRadius: "14px 14px 4px 4px",
        }}
      />
    </div>
  );
}

/** Skeleton — minimum visual until profile + ration resolve. */
function HomeSkeleton() {
  return (
    <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6">
      <div className="wax-seal opacity-60">⚜</div>
      <p className="text-sm italic text-gr-vellum-dim">
        On allume la chandelle…
      </p>
    </main>
  );
}
