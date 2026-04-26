/**
 * LeaderboardScreen — Tableau d'honneur with XP / Streak / Maîtrisées tabs.
 *
 * Wave 2b. Lifted from prototype/screen-extras.jsx → Leaderboard.
 *
 * Behavior:
 *   - useCompagnie() to know which compagnie we're in (and the user_id
 *     for "me" highlighting). If we're solo, redirect home.
 *   - tabs drive the `sort` arg to useLeaderboard; each tab caches
 *     independently for instant switching after first hit.
 *   - LeaderboardTable renders rows; lanterne rouge accent flagged by
 *     server.
 *
 * The "Lanterne rouge du jour" callout in the prototype is an extra
 * roast block at the bottom. We render it when the response includes
 * a lanterne_rouge entry (always, in practice — ≥1 member). The
 * "Le balancer au groupe" CTA wires to the share endpoint via
 * ShareToWhatsApp.
 */

"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { LeaderboardTable } from "@/components/compagnie/LeaderboardTable";
import { ShareToWhatsApp } from "@/components/compagnie/ShareToWhatsApp";
import { useCompagnie } from "@/lib/hooks/useCompagnie";
import { useLeaderboard } from "@/lib/hooks/useLeaderboard";
import { useProfile } from "@/lib/hooks/useProfile";
import type { LeaderboardSort } from "@/lib/api/types";

const TABS: ReadonlyArray<{ key: LeaderboardSort; label: string }> = [
  { key: "xp", label: "XP" },
  { key: "streak", label: "Streak" },
  { key: "mastered", label: "Maîtrisées" },
];

/** Tab-specific kicker copy. Lifted from the prototype. */
function tabKicker(sort: LeaderboardSort): string {
  switch (sort) {
    case "xp":
      return "◆ Points gagnés depuis le premier office.";
    case "streak":
      return "◆ Jours de séance d'affilée. Saute un jour, la bougie s'éteint.";
    case "mastered":
      return "◆ Phrases que tu sais par cœur.";
  }
}

export function LeaderboardScreen() {
  const router = useRouter();
  const [sort, setSort] = useState<LeaderboardSort>("xp");

  const { data: compagnieData, isLoading: compagnieLoading } =
    useCompagnie();
  const { data: profile } = useProfile();

  // If the user has no compagnie, send them home — there's nothing
  // for this screen to show. Redirect happens once we know.
  useEffect(() => {
    if (!compagnieLoading && compagnieData && !compagnieData.compagnie) {
      router.replace("/");
    }
  }, [compagnieData, compagnieLoading, router]);

  const compagnieId = compagnieData?.compagnie?.id ?? null;
  const leaderboard = useLeaderboard(compagnieId, sort);

  // Loading skeleton — wait for compagnie before deciding to render.
  if (compagnieLoading || !compagnieData?.compagnie) {
    return (
      <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6">
        <div className="wax-seal opacity-60">⚜</div>
        <p className="text-sm italic text-gr-vellum-dim">
          On déroule le tableau…
        </p>
      </main>
    );
  }

  const compagnie = compagnieData.compagnie;
  const lanterneRouge =
    leaderboard.data?.entries.find((e) => e.is_lanterne_rouge) ?? null;

  return (
    <main className="tx-night grain relative mx-auto flex min-h-dvh max-w-md flex-col overflow-hidden">
      {/* Top bar */}
      <header className="flex items-center gap-2.5 border-b border-gr-gold/15 px-4 py-3">
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Retour"
          className="text-lg leading-none text-gr-vellum-dim hover:text-gr-gold-bright"
        >
          ←
        </button>
        <div className="flex-1 font-display text-[11px] font-black uppercase tracking-rune text-gr-gold-bright">
          ◆ Tableau d&apos;honneur
        </div>
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 py-5">
        {/* Compagnie title block */}
        <div className="mb-3">
          <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            {compagnie.sigil} {compagnie.name}
          </div>
          <div className="t-quote mt-1 text-2xl uppercase leading-none text-gr-gold-bright">
            La compagnie
          </div>
          <div className="mt-1 text-[11.5px] italic text-gr-vellum-dim">
            « Y&apos;en a qui vont twister. »
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label="Trier le classement"
          className="mb-1 flex gap-1.5"
        >
          {TABS.map((t) => {
            const active = sort === t.key;
            return (
              <button
                key={t.key}
                role="tab"
                aria-selected={active}
                aria-controls={`leaderboard-${t.key}`}
                onClick={() => setSort(t.key)}
                type="button"
                className="flex-1 rounded-card py-2 font-display text-[11px] font-bold uppercase tracking-rune transition-colors"
                style={{
                  background: active
                    ? "rgba(255,214,107,0.15)"
                    : "transparent",
                  border: `1px solid ${active ? "#FFD66B" : "rgba(233,185,73,0.18)"}`,
                  color: active ? "#FFD66B" : "#8C7A4A",
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Tab kicker */}
        <div className="mb-3 text-center text-[10.5px] italic leading-tight text-gr-vellum-dim">
          {tabKicker(sort)}
        </div>

        {/* Table */}
        <div
          role="tabpanel"
          id={`leaderboard-${sort}`}
          aria-labelledby={`tab-${sort}`}
        >
          {leaderboard.isLoading ? (
            <div className="py-6 text-center text-[11px] italic text-gr-vellum-dim">
              On compte les sceaux…
            </div>
          ) : leaderboard.isError ? (
            <div className="py-6 text-center text-[11px] italic text-gr-blood-bright">
              Le héraut s&apos;est tu. Reviens plus tard.
            </div>
          ) : (
            <LeaderboardTable
              entries={leaderboard.data?.entries ?? []}
              sort={sort}
              meUserId={profile?.id ?? null}
            />
          )}
        </div>

        {/* Lanterne rouge roast box */}
        {lanterneRouge && (
          <div
            className="mt-4 rounded-sharp px-3 py-3"
            style={{
              background: "rgba(200,57,42,0.10)",
              border: "1px solid rgba(200,57,42,0.4)",
            }}
          >
            <div className="font-display text-[10px] uppercase tracking-rune text-gr-blood-bright">
              ◆ Lanterne rouge du jour
            </div>
            <div className="mt-1 font-display text-sm font-bold text-gr-vellum">
              {lanterneRouge.display_name} a{" "}
              <span className="text-gr-blood-bright">
                {lanterneRouge.mastered_count} phrase
                {lanterneRouge.mastered_count === 1 ? "" : "s"}
              </span>
              .{" "}
              <span className="italic text-gr-blood-bright/80">
                « Mortecouille… »
              </span>
            </div>
            {/* Share to WhatsApp — quick one-tap roast */}
            <div className="mt-2.5">
              <ShareToWhatsApp
                kind="fail"
                user={lanterneRouge.display_name}
                rankKey={lanterneRouge.rank_key}
                data={{
                  mastered_count: lanterneRouge.mastered_count,
                }}
                caption={`${lanterneRouge.display_name} est lanterne rouge aujourd'hui.`}
                label="Le balancer au groupe →"
                variant="secondary"
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
