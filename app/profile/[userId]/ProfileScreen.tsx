/**
 * ProfileScreen — read-only blason for compagnie members; editable for self.
 *
 * Wave 2b. Per prototype/screen-extras.jsx → Profile. Shows:
 *   - Crest medallion with the user's first letter, ringed in their rank color
 *   - Display name (Cinzel) + devise (italic)
 *   - Rank pill ("Chevalier", etc.)
 *   - Rank progress bar (mastered / next-rank-threshold)
 *   - 3 stat blocks: XP / Streak / Record
 *   - Per-character mastery breakdown (progress bars by character)
 *   - Top 3 mastered quotes ("Tes préférées")
 *
 * For Wave 2b we don't have a per-user mastery-by-character endpoint.
 * The breakdown is derived client-side from the seed corpus + the
 * member's mastered_count from the leaderboard cache. It's an
 * approximation — useful enough for the v1 reveal, not for trends.
 *
 * The "Modifier" button (only on self-profile) routes to /settings.
 * Settings is the existing edit surface for display_name / devise /
 * voice_pref / etc.
 */

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { useCompagnie } from "@/lib/hooks/useCompagnie";
import { useLeaderboard } from "@/lib/hooks/useLeaderboard";
import { useProfile } from "@/lib/hooks/useProfile";
import {
  characters,
  quotes,
  rankFor,
  type CharacterKey,
} from "@/lib/seed/quotes";
import type { CompagnieMember, LeaderboardEntry } from "@/lib/api/types";

interface ProfileScreenProps {
  userId: string;
  currentUserId: string;
}

export function ProfileScreen({
  userId,
  currentUserId,
}: ProfileScreenProps) {
  const router = useRouter();
  const isSelf = userId === currentUserId;

  // Self-profile pulls from /api/profile (edit-friendly).
  // Other-profile pulls from compagnie member list (already cached).
  const { data: selfProfile } = useProfile();
  const { data: compagnieData } = useCompagnie();

  // Leaderboard gives us xp / streak / mastered_count / rank_key for
  // any compagnie member. Fetch it whenever we have a compagnie id —
  // the cache is shared with the /compagnie page.
  const compagnieId = compagnieData?.compagnie?.id ?? null;
  const { data: leaderboardData } = useLeaderboard(compagnieId, "xp");

  // Find the target member.
  const member: CompagnieMember | null =
    compagnieData?.members.find((m) => m.user_id === userId) ?? null;

  // Find the leaderboard entry for stats.
  const entry: LeaderboardEntry | null =
    leaderboardData?.entries.find((e) => e.user_id === userId) ?? null;

  // ── Resolve display fields from whichever source has them ──
  // Priority for self: profile > member > entry.
  // Priority for other: member > entry > placeholder.
  const displayName = isSelf
    ? (selfProfile?.display_name ??
      member?.display_name ??
      entry?.display_name ??
      "Visiteur")
    : (member?.display_name ?? entry?.display_name ?? "Inconnu");

  const devise = isSelf
    ? (selfProfile?.devise ?? "Que trépasse si je faiblis")
    : null; // We don't expose other users' devise via the compagnie list yet.

  const favoriteCharacter = (
    isSelf
      ? (selfProfile?.favorite_character ?? member?.favorite_character)
      : member?.favorite_character
  ) as CharacterKey | null | undefined;

  // Stats — entries on leaderboard if available; otherwise zeros.
  const xp = entry?.xp ?? 0;
  const streak = entry?.streak ?? 0;
  const mastered = entry?.mastered_count ?? 0;

  // Rank computation. Total live quotes = corpus length (Wave 2b: all
  // seed quotes are live). Once we have a quotes table with a state
  // column we'll use that.
  const totalQuotes = quotes.length;
  const { rank, toNext, nextRank } = rankFor(mastered, totalQuotes);

  // Empty state — user not in our compagnie + not us.
  // Only after compagnieData has resolved (otherwise it's loading).
  if (compagnieData && !member && !isSelf) {
    return (
      <main className="tx-night relative mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-3 px-6">
        <div className="wax-seal opacity-40">⚜</div>
        <p className="text-sm italic text-gr-vellum-dim">
          Pas de blason sous ce sceau.
        </p>
        <Link
          href="/"
          className="font-display text-[11px] uppercase tracking-rune text-gr-gold-bright"
        >
          ← Retour au feu
        </Link>
      </main>
    );
  }

  // Per-character breakdown — total quotes per character from seed corpus.
  const totalsByChar = quotes.reduce<Record<string, number>>(
    (acc, q) => {
      acc[q.chr] = (acc[q.chr] ?? 0) + 1;
      return acc;
    },
    {}
  );
  // We don't have a real per-character mastered count yet. As a v1
  // visual, distribute the user's `mastered` proportionally across
  // their characters. This is a placeholder — when /api/profile/mastery
  // ships, swap to real per-character data.
  const TOP_CHARACTERS: CharacterKey[] = [
    "Godefroy",
    "Jacquouille",
    "Jacquart",
    "Béatrice",
  ];
  const breakdown = TOP_CHARACTERS.map((chr) => {
    const total = totalsByChar[chr] ?? 0;
    // Proportional placeholder: how many of the user's mastered quotes
    // would be this character if mastery was uniformly distributed.
    const proportional =
      totalQuotes > 0
        ? Math.min(total, Math.round((mastered * total) / totalQuotes))
        : 0;
    return {
      name: chr,
      done: proportional,
      total,
      color: characters[chr]?.color ?? "#E9B949",
    };
  });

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
          ◆ {isSelf ? "Ton blason" : "Blason"}
        </div>
        {isSelf && (
          <Link
            href="/settings"
            className="rounded-sharp border border-gr-gold/30 bg-transparent px-2.5 py-1 font-display text-[10px] font-bold uppercase tracking-rune text-gr-vellum-3 hover:text-gr-gold-bright"
          >
            Modifier
          </Link>
        )}
      </header>

      <div className="no-scrollbar flex-1 overflow-y-auto pb-8">
        {/* Crest */}
        <div
          className="border-b border-gr-gold/10 px-4 py-6 text-center"
          style={{
            background:
              "radial-gradient(ellipse 80% 60% at 50% 30%, rgba(255,214,107,0.12), transparent 70%)",
          }}
        >
          <div
            className="mx-auto grid place-items-center"
            style={{
              width: 96,
              height: 108,
              background: `linear-gradient(180deg, ${rank.color} 0%, #6B4F12 100%)`,
              clipPath:
                "polygon(50% 0, 100% 18%, 100% 70%, 50% 100%, 0 70%, 0 18%)",
              boxShadow:
                "inset 0 0 0 2px rgba(255,255,255,0.2), inset 0 0 24px rgba(0,0,0,0.4)",
            }}
            aria-hidden
          >
            <div
              className="font-display text-5xl font-black"
              style={{
                color: "#1A0F03",
                textShadow: "0 1px 0 rgba(255,255,255,0.2)",
              }}
            >
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          </div>
          <div className="t-quote mt-3 text-2xl uppercase leading-none text-gr-gold-bright">
            {displayName}
          </div>
          {devise && (
            <div className="mt-1 text-xs italic text-gr-vellum-3">
              « {devise} »
            </div>
          )}
          <div
            className="mt-3 inline-block rounded-full border bg-gr-gold/10 px-2.5 py-1"
            style={{ borderColor: "rgba(233,185,73,0.4)" }}
          >
            <span
              className="font-display text-[10px] font-black uppercase tracking-rune"
              style={{ color: rank.color }}
            >
              {rank.name}
            </span>
          </div>
        </div>

        {/* Rank progress bar */}
        <div className="px-4 pt-4">
          <div className="flex justify-between font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
            <span>{rank.name}</span>
            {nextRank ? (
              <span>
                {mastered} / {Math.ceil(nextRank.minPct * totalQuotes)} →{" "}
                {nextRank.name}
              </span>
            ) : (
              <span>Sommet atteint</span>
            )}
          </div>
          <div
            className="mt-1.5 h-2 overflow-hidden rounded-sharp border"
            style={{
              background: "rgba(0,0,0,0.4)",
              borderColor: "rgba(233,185,73,0.2)",
            }}
          >
            <div
              className="h-full"
              style={{
                width: `${totalQuotes > 0 ? Math.min(100, (mastered / totalQuotes) * 100) : 0}%`,
                background:
                  "linear-gradient(90deg, #C8392A, #E9B949, #FFD66B)",
              }}
            />
          </div>
          {nextRank && toNext > 0 && (
            <div className="mt-1.5 text-[11px] italic text-gr-gold-bright">
              +{toNext} phrase{toNext === 1 ? "" : "s"} pour devenir{" "}
              {nextRank.name}.
            </div>
          )}
        </div>

        {/* Stat blocks */}
        <div className="grid grid-cols-3 gap-2 px-4 pt-4">
          <StatBlock label="XP" value={xp.toLocaleString("fr-FR")} accent="#FFD66B" />
          <StatBlock
            label="Streak"
            value={`${streak} ${streak === 1 ? "j" : "j"}`}
            accent="#FF7A11"
          />
          <StatBlock
            label="Maîtrisées"
            value={mastered.toString()}
            accent="#9CAE3D"
          />
        </div>

        {/* Per-character mastery breakdown */}
        <section className="px-4 pt-5">
          <div className="mb-2 font-display text-[11px] uppercase tracking-rune-wide text-gr-vellum-dim">
            ◆ Ta collection{" "}
            <span className="text-gr-vellum-3">
              · phrases que tu sais par cœur
            </span>
          </div>
          <p className="mb-3 text-[11.5px] italic text-gr-vellum-dim">
            {mastered} phrase{mastered === 1 ? "" : "s"} scellée
            {mastered === 1 ? "" : "s"}. Une phrase rentre ici quand tu
            l&apos;as réussie 3 fois d&apos;affilée.
          </p>

          {breakdown.map((row) => {
            const pct = row.total === 0 ? 0 : (row.done / row.total) * 100;
            return (
              <div key={row.name} className="mb-2.5">
                <div className="flex items-center gap-2">
                  <div className="flex-1 font-display text-xs font-bold text-gr-vellum">
                    {row.name}
                  </div>
                  <div className="font-display text-xs font-black text-gr-gold-bright">
                    {row.done}
                    <span className="text-gr-vellum-dim">
                      {" "}/ {row.total}
                    </span>
                  </div>
                </div>
                <div
                  className="mt-1 h-1.5 overflow-hidden rounded-sharp border"
                  style={{
                    background: "rgba(0,0,0,0.4)",
                    borderColor: "rgba(233,185,73,0.15)",
                  }}
                >
                  <div
                    className="h-full"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${row.color}, ${row.color}CC)`,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </section>

        {/* Favorite character ribbon — only if set */}
        {favoriteCharacter && (
          <section className="px-4 pt-3">
            <div className="rounded-card border border-dashed border-gr-gold/20 px-3 py-2.5 text-center">
              <div className="font-display text-[10px] uppercase tracking-rune text-gr-vellum-dim">
                ◇ Personnage favori
              </div>
              <div className="mt-1 font-display text-sm font-bold text-gr-gold-bright">
                {favoriteCharacter}
              </div>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

/** Stat tile — bold colored number above a small dim label. */
function StatBlock({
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
      className="rounded-card border px-2 py-3 text-center"
      style={{
        background: "rgba(232,215,166,0.05)",
        borderColor: "rgba(233,185,73,0.18)",
      }}
    >
      <div
        className="font-display text-xl font-black"
        style={{ color: accent }}
      >
        {value}
      </div>
      <div className="mt-0.5 font-display text-[9.5px] uppercase tracking-rune text-gr-vellum-dim">
        {label}
      </div>
    </div>
  );
}
