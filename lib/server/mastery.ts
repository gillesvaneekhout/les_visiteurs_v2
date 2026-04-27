import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/lib/db.types";

// ---------------------------------------------------------------------
// Mastery state machine — pure rules + DB interaction.
//
// CURRENT THRESHOLDS (Wave 7d — "fun + progress" pass)
//   • Promote 'seen' → 'mastered' on 2 correct-in-a-row.
//     No multi-day requirement — players need to feel real progress
//     within a single session, not "come back tomorrow to see if it
//     stuck".
//   • Demote 'mastered' → 'seen' after 3 misses in a row.
//     Generous — a single bad answer doesn't undo mastery.
//
// HISTORY
//   Wave 1 originally required 3 correct + 2 distinct days. Gilles
//   playtested with friends and found the mastery progression too slow
//   (3 perfect sessions for the same quote across multiple days = real
//   grind for what's a casual French-comedy game). The 2-streak/no-
//   multi-day model lands faster wins without making mastery trivial
//   (a single lucky guess still isn't enough).
//
// SCHEMA INTERPRETATION
//   The mastery table only carries (correct_count, miss_count, state,
//   last_seen_at). We treat the counters as STREAKS:
//     • correct_count = rolling streak of corrects since last miss
//     • miss_count    = rolling streak of misses since last correct
//   This is a documented divergence from "literal totals" so the
//   locked schema can express streak-based rules with no migration.
// ---------------------------------------------------------------------

/** A row from public.mastery typed against Database. */
export type MasteryRow = Database["public"]["Tables"]["mastery"]["Row"];

/** Outcome of a single quote in a session: did the user get it right? */
export type QuoteOutcome = {
  quote_id: string;
  correct: boolean;
};

/** Result returned to callers after applyQuoteOutcome runs. */
export type ApplyOutcomeResult = {
  row: MasteryRow;
  /** True iff this outcome flipped the row from 'seen' → 'mastered'. */
  promoted: boolean;
  /** True iff this outcome flipped the row from 'mastered' → 'seen'. */
  demoted: boolean;
};

// ─────────────────────────────────────────────────────────────────
// Pure rule predicates (unit-testable without a DB)
// ─────────────────────────────────────────────────────────────────

/** Today's date (YYYY-MM-DD) extracted from a TIMESTAMPTZ string. */
export function dateKey(timestamptz: string | Date): string {
  const d = typeof timestamptz === "string" ? new Date(timestamptz) : timestamptz;
  // toISOString() gives YYYY-MM-DDTHH:MM:SSZ; we want the date in UTC since
  // last_seen_at is stored as TIMESTAMPTZ and our cron also runs in UTC.
  return d.toISOString().slice(0, 10);
}

/**
 * Threshold for promoting 'seen' → 'mastered'. Wave 1 was 3, Wave 7d
 * lowered to 2 for the "fun + progress" pass. Exported so tests stay
 * tied to the constant rather than a magic number.
 */
export const PROMOTE_CORRECT_STREAK = 2;

/** Threshold for demoting 'mastered' → 'seen'. Stays at 3 — generous. */
export const DEMOTE_MISS_STREAK = 3;

/**
 * Decide whether `seen` → `mastered` should fire.
 *
 * Inputs reflect the row state AFTER the current outcome has been applied
 * (i.e. correct_count is post-increment, miss_count is post-reset).
 *
 * The lastSeenDate / todayDate args are kept on the function signature
 * for future use (e.g. if we re-introduce a multi-day requirement) and
 * to keep call sites stable, but we no longer use them for the promotion
 * gate. Callers can pass any string.
 */
export function shouldPromote(args: {
  state: MasteryRow["state"];
  correctCountAfter: number;
  missCountAfter: number;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  lastSeenDate: string;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  todayDate: string;
}): boolean {
  if (args.state === "mastered") return false;
  // N correct in a row (Wave 7d: N=2, was 3 in Wave 1).
  if (args.correctCountAfter < PROMOTE_CORRECT_STREAK) return false;
  // No miss in the streak — checked via miss_count = 0.
  if (args.missCountAfter !== 0) return false;
  return true;
}

/** Decide whether `mastered` → `seen` should fire. */
export function shouldDemote(args: {
  state: MasteryRow["state"];
  missCountAfter: number;
}): boolean {
  if (args.state !== "mastered") return false;
  return args.missCountAfter >= DEMOTE_MISS_STREAK;
}

// ─────────────────────────────────────────────────────────────────
// DB interaction
// ─────────────────────────────────────────────────────────────────

/**
 * Apply a single per-quote outcome to mastery state and return the new row.
 *
 * Idempotency: each call is one row mutation; replay-safe because the
 * counters move monotonically with the same input. (Replay of the SAME
 * session would double-count, so callers must dedupe at the session
 * level — sessions inserts are append-only.)
 *
 * Errors bubble up — the calling route handler decides how to translate
 * them to HTTP.
 */
export async function applyQuoteOutcome(
  supabase: SupabaseClient<Database>,
  userId: string,
  outcome: QuoteOutcome
): Promise<ApplyOutcomeResult> {
  // 1. Read the existing row (if any). Limit(1).maybeSingle() returns null
  //    cleanly when the row doesn't exist yet.
  const { data: existing, error: readErr } = await supabase
    .from("mastery")
    .select("*")
    .eq("user_id", userId)
    .eq("quote_id", outcome.quote_id)
    .maybeSingle();

  if (readErr) throw readErr;

  const now = new Date();
  const todayDate = dateKey(now);

  // Pre-update snapshot used by the rule predicates.
  const prevState: MasteryRow["state"] = existing?.state ?? "seen";
  const prevCorrect = existing?.correct_count ?? 0;
  const prevMiss = existing?.miss_count ?? 0;
  const prevLastSeenDate = existing
    ? dateKey(existing.last_seen_at)
    : todayDate; // first encounter — treat as today, so promotion can't fire yet.

  // 2. Apply the streak-style update.
  let nextCorrect: number;
  let nextMiss: number;
  if (outcome.correct) {
    nextCorrect = prevCorrect + 1;
    nextMiss = 0;
  } else {
    nextCorrect = 0;
    nextMiss = prevMiss + 1;
  }

  // 3. Decide state transitions.
  let nextState: MasteryRow["state"] = prevState;
  let promoted = false;
  let demoted = false;

  if (
    shouldPromote({
      state: prevState,
      correctCountAfter: nextCorrect,
      missCountAfter: nextMiss,
      lastSeenDate: prevLastSeenDate,
      todayDate,
    })
  ) {
    nextState = "mastered";
    promoted = true;
  } else if (
    shouldDemote({
      state: prevState,
      missCountAfter: nextMiss,
    })
  ) {
    nextState = "seen";
    demoted = true;
  }

  // 4. Upsert via INSERT ... ON CONFLICT through the Supabase upsert API.
  //    onConflict targets the composite PK (user_id, quote_id).
  const { data: written, error: writeErr } = await supabase
    .from("mastery")
    .upsert(
      {
        user_id: userId,
        quote_id: outcome.quote_id,
        state: nextState,
        correct_count: nextCorrect,
        miss_count: nextMiss,
        last_seen_at: now.toISOString(),
      },
      { onConflict: "user_id,quote_id" }
    )
    .select("*")
    .single();

  if (writeErr) throw writeErr;

  return { row: written, promoted, demoted };
}
