import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/db.types";

// ---------------------------------------------------------------------
// Streak state machine — pure rules + DB interaction.
//
// Rules (from README):
//   • current_streak += 1 on each NEW calendar day with a completed session.
//   • A "completed session" = correct_count >= 4 / 6 (we use the threshold
//     as a parameter so future-proofing for variable ration sizes is easy).
//   • Multiple completed sessions on the same calendar day count once.
//   • Reset to 0 when a calendar day passes with no qualifying session
//     (i.e. today - last_played_date > 1 day at the moment of the next
//     completed session).
//
// We compute and persist on each session insert. The streaks row is
// upserted (one row per user, PK on user_id).
// ---------------------------------------------------------------------

export type StreakRow = Database["public"]["Tables"]["streaks"]["Row"];

/** Default "completed" threshold from the README — 4 correct out of 6. */
export const DEFAULT_STREAK_THRESHOLD = 4;

/**
 * Test whether a session score qualifies as "completed" for streak purposes.
 *
 * Pulled out as a pure function so route code can reuse it (e.g. to set
 * the `RATION TENUE` vs `RATION ROMPUE` outro headline).
 */
export function isCompletedSession(args: {
  correctCount: number;
  threshold?: number;
}): boolean {
  const min = args.threshold ?? DEFAULT_STREAK_THRESHOLD;
  return args.correctCount >= min;
}

/** Number of whole calendar days between two YYYY-MM-DD strings. */
export function daysBetween(earlier: string, later: string): number {
  // Parse via Date.UTC to avoid local-timezone surprises. Both dates are
  // YYYY-MM-DD which Date interprets as midnight UTC for ISO-format strings.
  const a = Date.parse(`${earlier}T00:00:00Z`);
  const b = Date.parse(`${later}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/**
 * Compute the next streak state given the prior cached state and today's
 * outcome. Pure — no DB calls.
 *
 * Logic:
 *   completed=false (didn't hit threshold today)
 *     → leave streaks unchanged. The outro shows "RATION ROMPUE" but the
 *       streak doesn't reset YET — we only reset on a NEW day with no
 *       qualifying session, not on a failed attempt the same day.
 *
 *   completed=true and last_played_date IS today
 *     → already counted today; do nothing.
 *
 *   completed=true and last_played_date IS yesterday
 *     → +1 to current_streak, update last_played_date.
 *
 *   completed=true and last_played_date IS NULL or older than yesterday
 *     → streak resets to 1 (we still played today, so it's a new run).
 *
 *   best_streak tracks max(best_streak, current_streak after the update).
 */
export function computeNextStreak(args: {
  prev: {
    current_streak: number;
    best_streak: number;
    last_played_date: string | null;
  };
  today: string;
  completed: boolean;
}): {
  current_streak: number;
  best_streak: number;
  last_played_date: string | null;
  /** True if the call moved the counter (caller may surface this in UI). */
  changed: boolean;
} {
  const { prev, today, completed } = args;

  // No-op: the day's session didn't qualify.
  if (!completed) {
    return { ...prev, changed: false };
  }

  // Already counted today.
  if (prev.last_played_date === today) {
    return { ...prev, changed: false };
  }

  let nextCurrent: number;
  if (prev.last_played_date == null) {
    nextCurrent = 1;
  } else {
    const gap = daysBetween(prev.last_played_date, today);
    if (gap === 1) {
      nextCurrent = prev.current_streak + 1;
    } else if (gap <= 0) {
      // Same-day was handled above; gap < 0 is data corruption (today is
      // before last_played_date). Fall through to a safe restart.
      nextCurrent = 1;
    } else {
      // Gap >= 2 days: streak broke; this session starts a new one.
      nextCurrent = 1;
    }
  }

  const nextBest = Math.max(prev.best_streak, nextCurrent);

  return {
    current_streak: nextCurrent,
    best_streak: nextBest,
    last_played_date: today,
    changed: true,
  };
}

/**
 * Persist the next streak state for `userId`, computed from `prev` (read
 * from DB) and the session result.
 *
 * Returns the upserted row.
 */
export async function applySessionToStreak(
  supabase: SupabaseClient<Database>,
  userId: string,
  args: {
    today: string; // YYYY-MM-DD in user-local time (caller decides tz)
    completed: boolean;
  }
): Promise<StreakRow> {
  const { data: prev, error: readErr } = await supabase
    .from("streaks")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (readErr) throw readErr;

  const baseline = prev ?? {
    user_id: userId,
    current_streak: 0,
    best_streak: 0,
    last_played_date: null,
    best_trous_streak: 0,
  };

  const next = computeNextStreak({
    prev: {
      current_streak: baseline.current_streak,
      best_streak: baseline.best_streak,
      last_played_date: baseline.last_played_date,
    },
    today: args.today,
    completed: args.completed,
  });

  const { data: written, error: writeErr } = await supabase
    .from("streaks")
    .upsert(
      {
        user_id: userId,
        current_streak: next.current_streak,
        best_streak: next.best_streak,
        last_played_date: next.last_played_date,
        best_trous_streak: baseline.best_trous_streak,
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (writeErr) throw writeErr;
  return written;
}
