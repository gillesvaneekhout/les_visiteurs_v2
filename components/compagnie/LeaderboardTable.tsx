/**
 * LeaderboardTable — sortable rows + lanterne rouge highlight.
 *
 * Wave 2b. Used inside the /compagnie page. The XP / Streak / Maîtrisées
 * tabs above this component swap the `sort` prop, which:
 *   - reads from a different query key (handled by useLeaderboard)
 *   - changes which numeric field renders in the right-hand column
 *
 * The "lanterne rouge" (red lantern, i.e. last place) is flagged by the
 * server (`is_lanterne_rouge: true` on exactly one entry per response).
 * We surface it with a deep-red accent + a "lanterne rouge" pill.
 *
 * Why no client-side sort?
 *   The server is already sorted by the requested field, with stable
 *   tiebreakers (display_name asc). Re-sorting on the client would
 *   risk drift if those tiebreakers ever change.
 */

"use client";

import Link from "next/link";

import { Sigil } from "@/components/Sigil";
import type {
  LeaderboardEntry,
  LeaderboardSort,
} from "@/lib/api/types";
import { ranks, type CharacterKey } from "@/lib/seed/quotes";
import { isLive } from "@/lib/hooks/useHeartbeat";

interface LeaderboardTableProps {
  entries: LeaderboardEntry[];
  /** Drives which numeric column shows on the right. */
  sort: LeaderboardSort;
  /** UUID of the signed-in user, so we highlight "(toi)". */
  meUserId: string | null;
}

export function LeaderboardTable({
  entries,
  sort,
  meUserId,
}: LeaderboardTableProps) {
  if (entries.length === 0) {
    return (
      <div className="py-6 text-center text-[11px] italic text-gr-vellum-dim">
        Personne n&apos;a encore tenu une ration. Sois le premier.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {entries.map((e, i) => (
        <LeaderboardRow
          key={e.user_id}
          entry={e}
          sort={sort}
          isMe={e.user_id === meUserId}
          podium={i < 3}
        />
      ))}
    </div>
  );
}

/**
 * One row. Three layouts depending on rank:
 *   - Top 3 → gold accents, podium glyphs (♛ / ❖ / ❉)
 *   - Mid  → standard vellum row
 *   - Lanterne rouge → blood-red border + pill
 */
function LeaderboardRow({
  entry,
  sort,
  isMe,
  podium,
}: {
  entry: LeaderboardEntry;
  sort: LeaderboardSort;
  isMe: boolean;
  podium: boolean;
}) {
  const character = (entry.favorite_character ??
    "Godefroy") as CharacterKey;

  const rank = ranks.find((r) => r.key === entry.rank_key) ?? ranks[0];

  // Which number lives in the right-hand cell, and its unit.
  const value =
    sort === "xp"
      ? entry.xp
      : sort === "streak"
        ? entry.streak
        : entry.mastered_count;
  const unit = sort === "streak" ? " j" : "";

  // Subline copy varies by tab — matches the prototype's text.
  const subline =
    sort === "xp"
      ? `${entry.mastered_count} phrases · ${entry.streak}j`
      : sort === "streak"
        ? `${entry.streak} ${entry.streak === 1 ? "jour" : "jours"} d'affilée`
        : rank.name;

  // Visual style — lanterne rouge wins; otherwise gold-glow on me; standard vellum.
  const containerStyle: React.CSSProperties = entry.is_lanterne_rouge
    ? {
        background: "rgba(200,57,42,0.10)",
        border: "1px solid rgba(200,57,42,0.5)",
      }
    : isMe
      ? {
          background:
            "linear-gradient(90deg, rgba(255,214,107,0.18), rgba(255,214,107,0.04))",
          border: "1px solid #FFD66B",
        }
      : {
          background: "rgba(232,215,166,0.04)",
          border: "1px solid rgba(233,185,73,0.14)",
        };

  return (
    <Link
      href={`/profile/${entry.user_id}`}
      aria-label={`Blason de ${entry.display_name}`}
      className="rounded-sharp focus:outline-none focus-visible:ring-1 focus-visible:ring-gr-gold-bright"
    >
      <div
        className="flex items-center gap-3 rounded-sharp px-3 py-2.5"
        style={containerStyle}
      >
        {/* Position glyph — podium glyphs for top 3, else numeric */}
        <div
          className="w-6 text-center font-display text-lg font-black"
          style={{ color: podium ? "#FFD66B" : "#8C7A4A" }}
        >
          {entry.position === 1
            ? "♛"
            : entry.position === 2
              ? "❖"
              : entry.position === 3
                ? "❉"
                : entry.position}
        </div>

        {/* Wave 7h: pass entry.avatar_url + live so the full
            leaderboard matches the home widget — uploaded user
            photos take priority over the character portrait, and
            the green dot reflects 5-min heartbeat activity. */}
        <Sigil
          name={character}
          size={36}
          ring
          photoUrl={entry.avatar_url}
          live={isLive(entry.last_active_at)}
        />

        <div className="min-w-0 flex-1">
          <div className="font-display text-sm font-bold text-gr-gold-bright">
            <span className="truncate">{entry.display_name}</span>
            {isMe && (
              <span className="ml-1.5 text-[10px] text-gr-vellum-dim">
                (toi)
              </span>
            )}
          </div>
          <div className="mt-0.5 text-[10.5px] text-gr-vellum-dim">
            {subline}
            {entry.is_lanterne_rouge && (
              <span className="ml-2 rounded-sharp border border-gr-blood-bright/50 bg-gr-blood-bright/10 px-1.5 py-0.5 font-display text-[8.5px] font-bold uppercase tracking-rune text-gr-blood-bright">
                Lanterne rouge
              </span>
            )}
          </div>
        </div>

        <div
          className="font-display text-lg font-black"
          style={{ color: podium ? "#FFD66B" : "#E8D7A6" }}
        >
          {value.toLocaleString("fr-FR")}
          {unit && (
            <span className="text-xs text-gr-vellum-dim">{unit}</span>
          )}
        </div>
      </div>
    </Link>
  );
}
