import type { SupabaseClient } from "@supabase/supabase-js";

import type { LeaderboardEntry, LeaderboardSort, RankKey } from "@/lib/api/types";
import type { CharacterKey } from "@/lib/seed/quotes";
import { quotes as corpus, rankFor } from "@/lib/seed/quotes";
import type { Database } from "@/lib/db.types";

// =====================================================================
// Compagnie leaderboard.
//
// XP MODEL
//   For Wave 2a we adopt the simplest defensible XP rule:
//
//     xp(user) = SUM(sessions.correct_count for that user)
//
//   That makes "play more, score more" → "more XP". It maps 1:1 to the
//   user's effort across their daily rations and is cheap to compute
//   (no row-by-row joins per user — one aggregate per compagnie).
//
//   The README floats "+ bonuses" eventually (rank-up, mastery streaks,
//   etc.). Those land in a future migration that adds an `xp_events`
//   table. For now the contract treats `xp` as a bare integer; the
//   formula is an implementation detail behind this function.
//
// SORT MODES
//   - "xp"        — primary sort by xp, descending.
//   - "streak"    — sort by current_streak descending, xp tiebreak.
//   - "mastered"  — sort by mastered_count descending, xp tiebreak.
//
// LANTERNE ROUGE
//   The last entry by the chosen sort is flagged with
//   is_lanterne_rouge=true. If there are <2 entries, no one is the
//   lanterne (otherwise a solo user would always be marked).
//
// RANK KEY
//   Computed via lib/seed/quotes#rankFor against the live corpus length.
//   The Wave 2a contract types `rank_key` as RankKey directly, so we
//   pass through the result.
// =====================================================================

// ─────────────────────────────────────────────────────────────────
// Pure helpers — unit-testable without a DB.
// ─────────────────────────────────────────────────────────────────

/**
 * Per-user aggregates the leaderboard reads. Keeping this as a plain
 * type lets us pre-compute these from any source (a DB read, a test
 * fixture, etc.) and pipe them through the pure ranker.
 */
export type LeaderboardAggregate = {
  user_id: string;
  display_name: string;
  favorite_character: CharacterKey | null;
  /** Wave 7f: user-uploaded avatar URL (NULL → character portrait fallback). */
  avatar_url: string | null;
  /** Wave 7g: heartbeat timestamp — drives the live-presence dot. */
  last_active_at: string | null;
  xp: number;
  streak: number;
  mastered_count: number;
};

/** Comparator: descending by `key`, with `xp` as the universal tiebreak. */
function byKeyDescThenXp(
  key: keyof Pick<
    LeaderboardAggregate,
    "xp" | "streak" | "mastered_count"
  >
): (a: LeaderboardAggregate, b: LeaderboardAggregate) => number {
  return (a, b) => {
    const aValue = a[key];
    const bValue = b[key];
    if (bValue !== aValue) return bValue - aValue;
    // Tiebreak: xp desc. If still tied, fall back to user_id for a
    // stable order so consecutive calls return rows in the same order.
    if (b.xp !== a.xp) return b.xp - a.xp;
    return a.user_id.localeCompare(b.user_id);
  };
}

/**
 * Rank a list of aggregates by the given sort, attach position +
 * lanterne_rouge marker, and convert to the API's `LeaderboardEntry`
 * shape (with the live-corpus rank key folded in).
 *
 * Pure — no DB; takes `totalLiveQuotes` so tests can pin the rank
 * boundaries deterministically.
 */
export function rankAggregates(args: {
  aggregates: LeaderboardAggregate[];
  sort: LeaderboardSort;
  totalLiveQuotes: number;
}): LeaderboardEntry[] {
  const { aggregates, sort, totalLiveQuotes } = args;

  const cmp = byKeyDescThenXp(
    sort === "xp"
      ? "xp"
      : sort === "streak"
        ? "streak"
        : "mastered_count"
  );

  const sorted = [...aggregates].sort(cmp);
  const lastIdx = sorted.length - 1;
  // Solo user (or empty group) — no lanterne. With one entry, marking
  // it as last would feel cruel and meaningless.
  const markLanterne = sorted.length > 1;

  return sorted.map((a, idx) => ({
    user_id: a.user_id,
    display_name: a.display_name,
    favorite_character: a.favorite_character,
    avatar_url: a.avatar_url,
    last_active_at: a.last_active_at,
    xp: a.xp,
    streak: a.streak,
    mastered_count: a.mastered_count,
    rank_key: rankFor(a.mastered_count, totalLiveQuotes).rank.key as RankKey,
    position: idx + 1,
    is_lanterne_rouge: markLanterne && idx === lastIdx,
  }));
}

// ─────────────────────────────────────────────────────────────────
// DB orchestrator
// ─────────────────────────────────────────────────────────────────

/**
 * Compute the leaderboard for a compagnie.
 *
 * Steps:
 *   1. Read members (with their joined_at).
 *   2. Read profiles for display_name + favorite_character.
 *   3. Read sessions (sum correct_count per user) for xp.
 *   4. Read streaks (current_streak per user).
 *   5. Read mastery (count where state='mastered' per user).
 *   6. Pipe into rankAggregates and return.
 *
 * Why all reads via the user-bound client (no admin):
 *   The user is a member of this compagnie (caller has already verified
 *   that), so RLS will return rows for the other members via the
 *   shares_compagnie_with helper:
 *     - profiles SELECT policy allows compagnie-mates.
 *     - sessions/streaks/mastery SELECT policies are self-only.
 *
 *   Wait — sessions/streaks/mastery are SELF-ONLY by RLS. That means
 *   a regular cookie-bound query for OTHER users' sessions returns 0
 *   rows. We need the ADMIN client for those reads, which is fine
 *   because we've already validated membership upstream.
 */
export async function computeLeaderboard(
  supabase: SupabaseClient<Database>,
  admin: SupabaseClient<Database>,
  compagnieId: string,
  sort: LeaderboardSort
): Promise<LeaderboardEntry[]> {
  // 1. Members of the compagnie. RLS allows us to read this if we're
  //    a member; the route layer guards against non-members upstream.
  const { data: memberRows, error: membersErr } = await supabase
    .from("compagnie_members")
    .select("user_id")
    .eq("compagnie_id", compagnieId);
  if (membersErr) throw membersErr;
  const memberIds = (memberRows ?? []).map((r) => r.user_id);
  if (memberIds.length === 0) return [];

  // 2. Profiles — the cookie-bound client can read these because each
  //    member shares the compagnie with us.
  const { data: profileRows, error: profErr } = await supabase
    .from("profiles")
    .select(
      "id, display_name, favorite_character, avatar_url, last_active_at"
    )
    .in("id", memberIds);
  if (profErr) throw profErr;
  const profilesById = new Map<
    string,
    {
      display_name: string;
      favorite_character: string | null;
      avatar_url: string | null;
      last_active_at: string | null;
    }
  >();
  for (const p of profileRows ?? []) {
    profilesById.set(p.id, {
      display_name: p.display_name,
      favorite_character: p.favorite_character,
      avatar_url: p.avatar_url,
      last_active_at: p.last_active_at,
    });
  }

  // 3. XP = SUM(sessions.correct_count) per user. PostgREST doesn't
  //    expose SUM aggregates over the standard JS client, so we read
  //    each member's sessions and aggregate in TS. With ≤5 members and
  //    ~1 session/day, the row count stays tiny — at 365 days × 5
  //    members that's 1825 rows max. Acceptable for Wave 2a.
  //
  //    Use the admin client because sessions are self-only under RLS.
  const { data: sessionRows, error: sessionsErr } = await admin
    .from("sessions")
    .select("user_id, correct_count")
    .in("user_id", memberIds);
  if (sessionsErr) throw sessionsErr;
  const xpByUser = new Map<string, number>();
  for (const s of sessionRows ?? []) {
    xpByUser.set(
      s.user_id,
      (xpByUser.get(s.user_id) ?? 0) + (s.correct_count ?? 0)
    );
  }

  // 4. Streaks — admin client (self-only RLS).
  const { data: streakRows, error: streakErr } = await admin
    .from("streaks")
    .select("user_id, current_streak")
    .in("user_id", memberIds);
  if (streakErr) throw streakErr;
  const streakByUser = new Map<string, number>();
  for (const r of streakRows ?? []) {
    streakByUser.set(r.user_id, r.current_streak ?? 0);
  }

  // 5. Mastery counts — admin client. We only need rows where
  //    state='mastered'.
  const { data: masteryRows, error: masteryErr } = await admin
    .from("mastery")
    .select("user_id, state")
    .in("user_id", memberIds)
    .eq("state", "mastered");
  if (masteryErr) throw masteryErr;
  const masteredByUser = new Map<string, number>();
  for (const m of masteryRows ?? []) {
    masteredByUser.set(m.user_id, (masteredByUser.get(m.user_id) ?? 0) + 1);
  }

  // 6. Build the aggregates and rank them.
  const aggregates: LeaderboardAggregate[] = memberIds.map((userId) => {
    const profile = profilesById.get(userId);
    return {
      user_id: userId,
      display_name: profile?.display_name ?? "Visiteur",
      favorite_character:
        (profile?.favorite_character as CharacterKey | null | undefined) ??
        null,
      avatar_url: profile?.avatar_url ?? null,
      last_active_at: profile?.last_active_at ?? null,
      xp: xpByUser.get(userId) ?? 0,
      streak: streakByUser.get(userId) ?? 0,
      mastered_count: masteredByUser.get(userId) ?? 0,
    };
  });

  return rankAggregates({
    aggregates,
    sort,
    totalLiveQuotes: corpus.length,
  });
}
