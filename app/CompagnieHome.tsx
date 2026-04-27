/**
 * CompagnieHome — the with-compagnie variant of /.
 *
 * Wave 2b. Renders when `useCompagnie()` resolves with a non-null
 * compagnie. Layout from prototype/screen-home.jsx:
 *   1. Top HUD strip (streak / xp / rank — re-using the SoloHome strip)
 *   2. Salutation + compagnie chip ("⚜ LES POTES")
 *   3. Week strip (same as solo)
 *   4. Hero ration card → /session
 *   5. CompagnieHero card with 5 seats + invite code (replaces the
 *      SoloHome's empty-seat block)
 *   6. "◆ La Compagnie" banter feed (BanterFeed component)
 *
 * What we didn't lift from the prototype:
 *   - The "◆ Évènements" featured row (Tournoi de midi + Chasse) — those
 *     belong to Phase 3 per the README. Stub or skip; we skip.
 *   - The "Le grimoire des trous" endless-cloze block — Phase 3.
 *
 * Onboarding gate, profile loading state, and the rank/streak HUD are
 * shared with SoloHome — we deliberately don't extract a HomeShell yet
 * (premature abstraction). If a third home variant lands, refactor.
 */

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import { BanterFeed } from "@/components/compagnie/BanterFeed";
import { CompagnieHero } from "@/components/compagnie/CompagnieHero";
import { useCompagnie } from "@/lib/hooks/useCompagnie";
import { useProfile } from "@/lib/hooks/useProfile";
import { useRationToday } from "@/lib/hooks/useRationToday";
import { useRegenerateRation } from "@/lib/hooks/useRegenerateRation";
import { LeaderboardWidget } from "@/components/home/LeaderboardWidget";
import { ranks } from "@/lib/seed/quotes";
import type { Compagnie, CompagnieMember } from "@/lib/api/types";

interface CompagnieHomeProps {
  /** Pre-fetched compagnie + members from useCompagnie. */
  compagnie: Compagnie;
  members: CompagnieMember[];
}

export function CompagnieHome({ compagnie, members }: CompagnieHomeProps) {
  const router = useRouter();

  // Onboarding gate — same as SoloHome.
  const { data: profile, isLoading: profileLoading } = useProfile();
  useEffect(() => {
    if (!profileLoading && profile && !profile.has_onboarded) {
      router.replace("/onboarding");
    }
  }, [profile, profileLoading, router]);

  // Today's ration — same as SoloHome. Compagnie rations are picked by
  // the cron job per-compagnie, so the API resolves it from the cookie.
  const { data: ration, isLoading: rationLoading } = useRationToday();
  // Wave 7d: regenerate today's ration on demand (group scope = whole
  // compagnie sees the new quotes too — that's intentional, "on en
  // refait une ?"). Streak/XP credit only fires for the first session
  // of the day per the streaks.ts logic, so this doesn't inflate.
  const regenerate = useRegenerateRation();

  // We also re-poll compagnie data — it's already in the cache from the
  // parent's prefetch, but we keep the live binding so member stats
  // update once realtime fires.
  const { data: compagnieData } = useCompagnie();

  if (profileLoading || rationLoading) {
    return (
      <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6">
        <div className="wax-seal opacity-60">⚜</div>
        <p className="text-sm italic text-gr-vellum-dim">
          On rallume le feu de la compagnie…
        </p>
      </main>
    );
  }

  if (profile && !profile.has_onboarded) return null;

  // Prefer the live data from useCompagnie when it's ready; fall back
  // to the props passed in from the parent. This keeps SSR-friendly
  // first paint AND lets realtime updates flow through.
  const liveCompagnie = compagnieData?.compagnie ?? compagnie;
  const liveMembers = compagnieData?.members ?? members;

  // ── Mock day strip — TODO Wave 3: wire real streak data ──
  const today = new Date().getDay();
  const days = ["D", "L", "M", "M", "J", "V", "S"];
  const week = days.map((d, i) => ({
    label: d,
    today: i === today,
    done: false,
  }));

  // Rank = computed by server in Wave 3. For now use first rank as a
  // safe default — the HUD is still a stub on the home screen.
  const rank = ranks[0];

  return (
    <main className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      {/* ── Brand bar ──
        Mirrors SoloHome's brand bar so the user feels "at home" after
        creating/joining a compagnie. Same wordmark, same height.
      */}
      <div
        className="flex items-center justify-center border-b border-gr-gold/10 bg-gr-coal px-4 py-1.5"
        aria-hidden
      >
        <span className="font-display text-[10px] font-black uppercase tracking-rune-wide text-gr-vellum-dim">
          ⚜ Le Grimoire
        </span>
      </div>

      {/* ── Top HUD strip ── */}
      <header className="flex items-center justify-between border-b border-gr-gold/20 bg-gradient-to-b from-gr-ink-2 to-gr-coal px-4 py-2">
        <div className="flex items-center gap-3 text-gr-gold">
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
          style={{
            color: rank.color,
            textShadow: "0 0 8px rgba(233,185,73,0.3)",
          }}
        >
          {rank.name}
        </div>
        <Link
          href="/settings"
          aria-label="Réglages"
          className="flex h-7 w-7 items-center justify-center text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ⚙
        </Link>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-6 pt-4">
        {/* Salutation row + compagnie chip */}
        <div className="mb-4 flex items-end justify-between">
          <div>
            <div className="font-display text-[11px] uppercase tracking-rune-wide text-gr-vellum-dim">
              {liveCompagnie.name}
            </div>
            <div className="t-quote mt-1 text-2xl uppercase leading-none text-gr-gold-bright">
              Salut, gentil.
            </div>
          </div>
          <Link
            href="/compagnie"
            // The "LES POTES" chip — taps through to the leaderboard.
            // The chip carries the compagnie's sigil so the user knows
            // at a glance which compagnie they're in.
            className="flex items-center gap-1.5 rounded-full border border-gr-gold/50 bg-gr-vellum/5 px-2.5 py-1 font-display text-[10px] font-black uppercase tracking-rune text-gr-gold-bright"
          >
            <span className="text-[11px]">{liveCompagnie.sigil}</span> LA
            COMPAGNIE
          </Link>
        </div>

        {/* Week strip — same look as SoloHome */}
        <div className="mb-5 flex gap-1.5">
          {week.map((d, i) => (
            <div
              key={i}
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

        {/* Leaderboard widget — Wave 7f. Top 3 by XP + your own row
            if you're below the podium. Always visible above the
            ration card so competition is the FIRST thing the eye
            lands on. Tap → /compagnie for the full board. */}
        <LeaderboardWidget compagnieId={liveCompagnie.id} userId={profile?.id} />

        {/* Hero ration card — Wave 7e unified one-button flow.
            Same logic as SoloHome: already_completed=true triggers
            regenerate-then-navigate, otherwise a plain navigate.
            The compagnie scope means the regenerate refreshes the
            shared compagnie ration — all members see the new quotes
            on their next /api/ration/today read. */}
        <div
          className="relative mb-4 rounded-phone border border-gr-gold-deep p-4"
          style={{
            background: "linear-gradient(180deg, #4A3010 0%, #2B1D11 100%)",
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
              if (ration?.already_completed) {
                try {
                  await regenerate.mutateAsync();
                } catch {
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

        {/* Le Grimoire entry — same CTA as on SoloHome. Browse-mode
            access to every quote / vocabulary entry / anachronism
            outside the daily ration loop (issue #11). */}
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

        {/* Compagnie hero — sigil + name + 5 seats + invite code */}
        <CompagnieHero
          compagnie={liveCompagnie}
          members={liveMembers}
        />

        {/* Banter feed */}
        <div className="mt-4 mb-2 font-display text-[11px] uppercase tracking-rune-wide text-gr-vellum-dim">
          ◆ Le héraut
        </div>
        <BanterFeed compagnieId={liveCompagnie.id} />
      </div>
    </main>
  );
}
