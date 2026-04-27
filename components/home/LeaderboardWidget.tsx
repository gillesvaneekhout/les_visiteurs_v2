/**
 * LeaderboardWidget — top-3 + your-rank widget for the home screen.
 *
 * Wave 7f: Gilles asked for "Leaderboards and competition... cleanly
 * displayed in landing page or very easy to access". This is the
 * easy-to-access slot — small card above (or alongside) the ration
 * card on home. Tap → /compagnie route for the full board.
 *
 * Behavior
 * --------
 * - Compagnie users: top-3 by XP (sigil + name + xp). Current user
 *   highlighted with a gold ring. If user is below position 3, their
 *   row is shown separately at the bottom with "···" filler so they
 *   see where they stand. "Voir tout →" footer routes to /compagnie.
 *
 * - Solo users: a soft prompt with the same height/visual weight,
 *   nudging toward /compagnie/new. We render the same widget shape
 *   so the home layout stays stable for everyone.
 *
 * Why XP and not streak/mastered
 * ------------------------------
 * XP is the universal currency — it grows every session. Streak is
 * binary per day; mastered jumps in chunks. XP gives the smoothest
 * "competition" feel and the highest day-to-day movement.
 */

"use client";

import Link from "next/link";
import { Sigil } from "@/components/Sigil";
import { useLeaderboard } from "@/lib/hooks/useLeaderboard";
import { isLive } from "@/lib/hooks/useHeartbeat";
import type { CharacterKey } from "@/lib/seed/quotes";

interface LeaderboardWidgetProps {
  /** Compagnie UUID, or null/undefined for solo users. */
  compagnieId: string | null | undefined;
  /** The current user's id — used to highlight their row + show their rank. */
  userId: string | null | undefined;
}

export function LeaderboardWidget({
  compagnieId,
  userId,
}: LeaderboardWidgetProps) {
  // ── Solo branch ──────────────────────────────────────────────────
  if (!compagnieId) {
    return (
      <Link
        href="/compagnie/new"
        className="mb-4 block rounded-card border border-gr-gold/25 bg-gr-coal/40 px-4 py-3 transition hover:border-gr-gold-bright"
      >
        <div className="flex items-center gap-3">
          <span className="text-2xl text-gr-gold/60" aria-hidden>
            🏆
          </span>
          <div className="flex-1">
            <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
              ◆ Le classement
            </div>
            <div className="mt-0.5 text-[12.5px] leading-snug text-gr-vellum">
              Sceller une compagnie pour défier tes potes —
              <span className="text-gr-gold"> qui maîtrise vraiment ?</span>
            </div>
          </div>
          <span className="text-gr-vellum-dim">→</span>
        </div>
      </Link>
    );
  }

  return <CompagnieLeaderboardCard compagnieId={compagnieId} userId={userId} />;
}

// ─────────────────────────────────────────────────────────────────
// Compagnie branch
// ─────────────────────────────────────────────────────────────────

function CompagnieLeaderboardCard({
  compagnieId,
  userId,
}: {
  compagnieId: string;
  userId: string | null | undefined;
}) {
  // Always sort by XP for the home widget — see component-level docs
  // for why (smoothest day-to-day movement = best competition feel).
  const { data, isLoading } = useLeaderboard(compagnieId, "xp");

  // Loading: render the same shell so the home doesn't shift layout
  // when the data arrives.
  if (isLoading || !data) {
    return (
      <div className="mb-4 rounded-card border border-gr-gold/15 bg-gr-coal/40 px-4 py-3">
        <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
          ◆ Le classement
        </div>
        <div className="mt-2 text-[11px] italic text-gr-vellum-dim/70">
          On compte les pierres precieuses…
        </div>
      </div>
    );
  }

  const entries = data.entries;
  const top3 = entries.slice(0, 3);
  // Find the current user's entry — could be in top-3 already, or below.
  const me = entries.find((e) => e.user_id === userId);
  const meBelowTop3 = me && me.position > 3;

  // Empty compagnie (just the founder, no sessions yet) — soft empty state.
  if (entries.length === 0) {
    return (
      <Link
        href="/compagnie"
        className="mb-4 block rounded-card border border-gr-gold/25 bg-gr-coal/40 px-4 py-3 transition hover:border-gr-gold-bright"
      >
        <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
          ◆ Le classement
        </div>
        <div className="mt-1 text-[12px] italic text-gr-vellum-dim">
          Personne n&apos;a encore décroché de point. À tes répliques&nbsp;!
        </div>
      </Link>
    );
  }

  return (
    <Link
      href="/compagnie"
      className="mb-4 block rounded-card border border-gr-gold/25 bg-gr-coal/40 px-4 py-3 transition hover:border-gr-gold-bright"
    >
      <div className="mb-2 flex items-center justify-between">
        <div className="font-display text-[10px] uppercase tracking-rune-wide text-gr-vellum-dim">
          ◆ Le classement · XP
        </div>
        <div className="text-[10px] uppercase tracking-rune text-gr-gold-deep">
          Voir tout →
        </div>
      </div>

      <ul className="flex flex-col gap-1.5">
        {top3.map((entry) => (
          <LeaderboardRow
            key={entry.user_id}
            position={entry.position}
            displayName={entry.display_name}
            character={entry.favorite_character}
            avatarUrl={entry.avatar_url}
            live={isLive(entry.last_active_at)}
            xp={entry.xp}
            isMe={entry.user_id === userId}
          />
        ))}
      </ul>

      {meBelowTop3 && me && (
        <>
          {/* "···" filler when there are members between top-3 and me */}
          {me.position > 4 && (
            <div className="mt-1.5 text-center text-[14px] leading-none text-gr-vellum-dim/40">
              ⋯
            </div>
          )}
          <ul className="mt-1.5 flex flex-col gap-1.5">
            <LeaderboardRow
              position={me.position}
              displayName={me.display_name}
              character={me.favorite_character}
              avatarUrl={me.avatar_url}
              live={isLive(me.last_active_at)}
              xp={me.xp}
              isMe={true}
            />
          </ul>
        </>
      )}
    </Link>
  );
}

// ─────────────────────────────────────────────────────────────────
// Single row
// ─────────────────────────────────────────────────────────────────

function LeaderboardRow({
  position,
  displayName,
  character,
  avatarUrl,
  live,
  xp,
  isMe,
}: {
  position: number;
  displayName: string;
  character: CharacterKey | null;
  avatarUrl: string | null;
  live: boolean;
  xp: number;
  isMe: boolean;
}) {
  // Medal emoji for top-3, plain rank number after.
  const medal =
    position === 1 ? "🥇" : position === 2 ? "🥈" : position === 3 ? "🥉" : null;

  return (
    <li
      className="flex items-center gap-2.5 rounded-sharp px-2 py-1"
      style={{
        background: isMe ? "rgba(255,214,107,0.08)" : "transparent",
        border: isMe
          ? "1px solid rgba(233,185,73,0.25)"
          : "1px solid transparent",
      }}
    >
      <div className="w-5 text-center text-sm">
        {medal ?? (
          <span className="font-display text-[11px] font-black text-gr-vellum-dim">
            {position}
          </span>
        )}
      </div>
      <Sigil
        name={(character as CharacterKey) ?? "Godefroy"}
        size={24}
        photoUrl={avatarUrl}
        live={live}
      />
      <div className="flex-1 truncate font-display text-[12px] font-bold text-gr-vellum">
        {displayName}
      </div>
      <div className="font-display text-[12px] font-black text-gr-gold-bright">
        {xp.toLocaleString("fr-FR")}
        <span className="ml-0.5 text-[9px] font-bold uppercase tracking-rune text-gr-gold-deep">
          xp
        </span>
      </div>
    </li>
  );
}
