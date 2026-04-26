/**
 * Cron-driven push scheduling (Wave 4a).
 *
 * Two top-level fan-out entrypoints — one per cron job:
 *
 *   triggerRationPushes(supabase, now?)
 *     "It's the user's ration_hour right now in Europe/Paris" — find
 *     every profile with notifs_on=true AND ration_hour === currentHour
 *     and push the daily-ration nudge.
 *
 *   triggerReengagementPushes(supabase, now?)
 *     "User has gone dark for 2+ days but had a streak going" — find
 *     every streaks row with current_streak > 0 AND last_played_date
 *     <= today - 2 days, joined to a profile with notifs_on=true.
 *     Push the J+2 re-engagement copy.
 *
 * Both return a SchedulerOutcome with counts so the cron handler can
 * log a one-line summary.
 *
 * The user-selection rules are pulled into pure helpers so vitest can
 * exercise them without spinning up Supabase:
 *
 *   currentParisHour(now)
 *   isReengagementCandidate(streakRow, today)
 *   buildRationPayload()         — constant, but typed as fn for symmetry
 *   buildReengagementPayload(streakDays)
 */

import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/db.types";
import {
  sendPushToUser,
  type PushPayload,
  type SendOptions,
  type SendResult,
} from "@/lib/server/push";

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

/** Aggregated outcome of a scheduler run. */
export type SchedulerOutcome = {
  /** Number of users we attempted to push to. */
  targeted_users: number;
  /** Sum of `sent` across all users. */
  total_sent: number;
  /** Sum of `cleaned_up` (410-Gone) across all users. */
  total_cleaned_up: number;
  /** Sum of `errors` across all users. */
  total_errors: number;
  /** Per-user details — small enough to log when N is small (≤5 friends). */
  per_user: Array<{ user_id: string; result: SendResult }>;
};

// ─────────────────────────────────────────────────────────────────
// Pure helpers (testable without DB)
// ─────────────────────────────────────────────────────────────────

/**
 * Return the current hour in Europe/Paris (0-23).
 *
 * We use Intl.DateTimeFormat instead of a libtime dep — Node 20 ships
 * the full ICU bundle so this is exact, including DST shifts.
 */
export function currentParisHour(now: Date = new Date()): number {
  const fmt = new Intl.DateTimeFormat("fr-FR", {
    hour: "2-digit",
    hour12: false,
    timeZone: "Europe/Paris",
  });
  const parts = fmt.formatToParts(now);
  const hourPart = parts.find((p) => p.type === "hour")?.value ?? "0";
  // Some locales emit "24" at midnight — clamp to 0..23 just in case.
  const hour = parseInt(hourPart, 10) % 24;
  return Number.isNaN(hour) ? 0 : hour;
}

/**
 * Today's calendar date in Europe/Paris as YYYY-MM-DD.
 *
 * Mirrors the convention used by lib/server/streaks.ts (callers pass
 * Paris-local dates) so date arithmetic across modules stays
 * consistent.
 */
export function todayInParis(now: Date = new Date()): string {
  const fmt = new Intl.DateTimeFormat("fr-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone: "Europe/Paris",
  });
  // fr-CA emits YYYY-MM-DD which is exactly what we want.
  return fmt.format(now);
}

/**
 * Count whole calendar days between two YYYY-MM-DD strings.
 *
 * Same impl as lib/server/streaks.daysBetween — duplicated here so the
 * scheduler doesn't import the streaks rule engine for one helper.
 */
export function daysBetween(earlier: string, later: string): number {
  const a = Date.parse(`${earlier}T00:00:00Z`);
  const b = Date.parse(`${later}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return 0;
  return Math.round((b - a) / 86400000);
}

/**
 * Should we send a re-engagement push to a user with this streak row?
 *
 * Rules:
 *   - current_streak > 0 (no point shaming a user who never played).
 *   - last_played_date is set.
 *   - last_played_date is at least 2 calendar days behind today (Paris
 *     local). 2 days = "you missed yesterday + today is fading."
 *
 * Pure: only depends on the inputs. Tests call this directly with
 * fixture rows.
 */
export function isReengagementCandidate(
  row: { current_streak: number | null; last_played_date: string | null },
  today: string
): boolean {
  if (!row.last_played_date) return false;
  if (!row.current_streak || row.current_streak <= 0) return false;
  return daysBetween(row.last_played_date, today) >= 2;
}

/** Static ration-time push payload — French, in voice. */
export function buildRationPayload(): PushPayload {
  return {
    title: "Le Grimoire de Montmirail",
    body: "Ohé, mon bon seigneur ! Ta ration t'attend.",
    url: "/",
  };
}

/**
 * Re-engagement push payload, parameterised by streak days. The exact
 * copy comes from the README's notification spec:
 *   "Diiiiingueu, t'as déserté ! Ton streak de N jours est en péril."
 */
export function buildReengagementPayload(streakDays: number): PushPayload {
  const dayWord = streakDays === 1 ? "jour" : "jours";
  return {
    title: "Le Grimoire de Montmirail",
    body: `Diiiiingueu, t'as déserté ! Ton streak de ${streakDays} ${dayWord} est en péril.`,
    url: "/",
  };
}

// ─────────────────────────────────────────────────────────────────
// Top-level entrypoints (DB-aware)
// ─────────────────────────────────────────────────────────────────

/**
 * Find every profile whose ration_hour matches the current Europe/Paris
 * hour AND has notifs_on=true, then send each the ration-time push.
 *
 * Race-on-cron note
 *   pg_cron fires every hour at :00 UTC; the TS handler then asks
 *   "what hour is it in Paris right now?". DST means the fire-time and
 *   the local-hour are slightly out of sync (the 2:00→3:00 spring-
 *   forward day skips one cron tick for affected users; the 3:00→2:00
 *   autumn-back day fires twice). For a friend-group app that's
 *   acceptable. If we ever care, switch the cron job to a per-hour
 *   schedule keyed off Europe/Paris and bypass this filter.
 */
export async function triggerRationPushes(
  supabase: SupabaseClient<Database>,
  now: Date = new Date(),
  opts: SendOptions = {}
): Promise<SchedulerOutcome> {
  const hour = currentParisHour(now);

  const { data, error } = await supabase
    .from("profiles")
    .select("id")
    .eq("notifs_on", true)
    .eq("ration_hour", hour);

  if (error) throw error;

  const userIds = (data ?? []).map((row) => row.id);
  return runFanOut(supabase, userIds, buildRationPayload(), opts);
}

/**
 * Find every streaks row that's "gone dark for 2+ days but had a
 * streak going", join to profiles for notifs_on, and push the
 * re-engagement copy.
 *
 * We could implement this in one SQL select with a join, but doing
 * the join in TS keeps the rules visible in the test surface and
 * lets us reuse isReengagementCandidate() unchanged.
 */
export async function triggerReengagementPushes(
  supabase: SupabaseClient<Database>,
  now: Date = new Date(),
  opts: SendOptions = {}
): Promise<SchedulerOutcome> {
  const today = todayInParis(now);

  // Step 1: streaks rows that look like candidates (we filter further
  // in TS using isReengagementCandidate).
  const { data: streakRows, error: streakErr } = await supabase
    .from("streaks")
    .select("user_id, current_streak, last_played_date")
    .gt("current_streak", 0)
    .not("last_played_date", "is", null);

  if (streakErr) throw streakErr;

  const candidates = (streakRows ?? []).filter((row) =>
    isReengagementCandidate(row, today)
  );

  if (candidates.length === 0) {
    return {
      targeted_users: 0,
      total_sent: 0,
      total_cleaned_up: 0,
      total_errors: 0,
      per_user: [],
    };
  }

  // Step 2: keep only candidates whose profile has notifs_on=true.
  const candidateUserIds = candidates.map((c) => c.user_id);
  const { data: profileRows, error: profileErr } = await supabase
    .from("profiles")
    .select("id, notifs_on")
    .in("id", candidateUserIds)
    .eq("notifs_on", true);

  if (profileErr) throw profileErr;

  const allowedUserIds = new Set((profileRows ?? []).map((p) => p.id));

  // Step 3: per-user fan-out with the streak-aware payload. We iterate
  // candidates (not profiles) so we have the streak count handy.
  const outcomes: Array<{ user_id: string; result: SendResult }> = [];
  for (const c of candidates) {
    if (!allowedUserIds.has(c.user_id)) continue;
    const result = await sendPushToUser(
      supabase,
      c.user_id,
      buildReengagementPayload(c.current_streak ?? 0),
      opts
    );
    outcomes.push({ user_id: c.user_id, result });
  }

  return aggregate(outcomes);
}

// ─────────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────────

/**
 * Fan out one payload across N users sequentially. Sequential keeps
 * the DB pressure flat (we have one or two clients on the free tier);
 * parallel would only help at scale we don't have.
 */
async function runFanOut(
  supabase: SupabaseClient<Database>,
  userIds: string[],
  payload: PushPayload,
  opts: SendOptions
): Promise<SchedulerOutcome> {
  const outcomes: Array<{ user_id: string; result: SendResult }> = [];
  for (const userId of userIds) {
    const result = await sendPushToUser(supabase, userId, payload, opts);
    outcomes.push({ user_id: userId, result });
  }
  return aggregate(outcomes);
}

function aggregate(
  outcomes: Array<{ user_id: string; result: SendResult }>
): SchedulerOutcome {
  let total_sent = 0;
  let total_cleaned_up = 0;
  let total_errors = 0;
  for (const o of outcomes) {
    total_sent += o.result.sent;
    total_cleaned_up += o.result.cleaned_up;
    total_errors += o.result.errors;
  }
  return {
    targeted_users: outcomes.length,
    total_sent,
    total_cleaned_up,
    total_errors,
    per_user: outcomes,
  };
}
