import { NextResponse } from "next/server";
import { z } from "zod";

import type { PostSessionResponse, RankKey } from "@/lib/api/types";
import { quotes as corpus, rankFor } from "@/lib/seed/quotes";
import { requireUser } from "@/lib/server/auth";
import { applyQuoteOutcome } from "@/lib/server/mastery";
import {
  applySessionToStreak,
  isCompletedSession,
} from "@/lib/server/streaks";
import { dateKeyInTz } from "@/lib/server/ration-builder";

// POST handlers don't get prerendered by default, but be explicit so the
// shape mirrors the other API routes in this folder.
export const dynamic = "force-dynamic";

// =====================================================================
// POST /api/session
//
// Records a finished daily-ration attempt. Steps (in order):
//   1. Validate the body shape with Zod.
//   2. Insert a row into public.sessions (RLS allows self-insert).
//   3. For each per_quote outcome, update mastery via applyQuoteOutcome.
//      Collect the IDs that flipped to 'mastered' (newly_mastered).
//   4. Update streaks via applySessionToStreak — it handles same-day
//      no-op, +1, or reset based on prior last_played_date.
//   5. Compute rank_changed by comparing pre/post mastered counts
//      against rank thresholds.
//   6. Write feed_events for each newly-mastered quote (if user is in
//      a compagnie), so the banter feed lights up. Same goes for a
//      rank crossing.
//   7. Return PostSessionResponse.
//
// TRANSACTIONALITY
//   We don't have access to a true Postgres transaction across the
//   Supabase REST client. The mutation order above is chosen so that:
//     - sessions insert is the source-of-truth event (idempotency
//       boundary for streaks / mastery is the SESSION).
//     - mastery and streak updates are individually idempotent on
//       the same input — replaying with the same outcomes is safe.
//     - feed_events are append-only and not duplicate-checked; if a
//       retry fires we accept the rare doubled feed event.
//   Future hardening could collapse all of this into a SECURITY DEFINER
//   SQL function, but for MVP the per-call latency budget is fine.
// =====================================================================

const TIMEZONE = "Europe/Paris";

const perQuoteSchema = z.object({
  quote_id: z.string().min(1).max(40),
  correct: z.boolean(),
});

const postSchema = z
  .object({
    ration_id: z.number().int().positive(),
    correct_count: z.number().int().min(0),
    total_count: z.number().int().min(0),
    hearts_left: z.number().int().min(0).max(3),
    duration_ms: z.number().int().min(0),
    per_quote: z.array(perQuoteSchema).min(1).max(20),
  })
  .strict();

export async function POST(request: Request) {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "JSON invalide." },
      { status: 400 }
    );
  }

  const parsed = postSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation",
        message: "Données de session invalides.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const body = parsed.data;

  // Sanity: every quote_id should exist in the static corpus. We don't
  // FK-enforce this in the DB, so the API does it.
  const corpusIds = new Set(corpus.map((q) => q.id));
  for (const pq of body.per_quote) {
    if (!corpusIds.has(pq.quote_id)) {
      return NextResponse.json(
        {
          error: "validation",
          message: `Citation inconnue : ${pq.quote_id}`,
        },
        { status: 400 }
      );
    }
  }

  // 1. Compute pre-session mastered count for rank-change detection.
  const { count: preMastered, error: preCountErr } = await supabase
    .from("mastery")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("state", "mastered");
  if (preCountErr) {
    console.error("[/api/session] pre-mastered count failed", {
      error: preCountErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Calcul du grimoire impossible." },
      { status: 500 }
    );
  }
  const preMasteredCount = preMastered ?? 0;

  // 2. Insert sessions row.
  const { data: sessionRow, error: insertSessionErr } = await supabase
    .from("sessions")
    .insert({
      user_id: user.id,
      ration_id: body.ration_id,
      correct_count: body.correct_count,
      total_count: body.total_count,
      hearts_left: body.hearts_left,
      duration_ms: body.duration_ms,
    })
    .select("id, completed_at")
    .single();

  if (insertSessionErr || !sessionRow) {
    console.error("[/api/session] insert failed", {
      error: insertSessionErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Session non enregistrée." },
      { status: 500 }
    );
  }

  // 3. Apply each outcome to mastery; collect newly_mastered AND
  //    newly_demoted IDs. We need both because rank is a function of
  //    mastered_count, and a session can both promote some quotes and
  //    demote others — leaving demotions out of the rank computation
  //    causes rank_changed to flip the wrong way (qa-release review
  //    finding, PR #3 comment 4320948644).
  const newlyMastered: string[] = [];
  const newlyDemoted: string[] = [];
  for (const pq of body.per_quote) {
    try {
      const result = await applyQuoteOutcome(supabase, user.id, pq);
      if (result.promoted) newlyMastered.push(pq.quote_id);
      if (result.demoted) newlyDemoted.push(pq.quote_id);
    } catch (err) {
      console.error("[/api/session] mastery update failed", {
        userId: user.id,
        quoteId: pq.quote_id,
        err,
      });
      // Continue — a single mastery failure shouldn't kill the whole
      // submission. The session row is already in.
    }
  }

  // 4. Streak update — based on whether the session score qualifies.
  const today = dateKeyInTz(new Date(), TIMEZONE);
  const completed = isCompletedSession({ correctCount: body.correct_count });
  let streakAfter = 0;
  try {
    const streakRow = await applySessionToStreak(supabase, user.id, {
      today,
      completed,
    });
    streakAfter = streakRow.current_streak;
  } catch (err) {
    console.error("[/api/session] streak update failed", { err });
    // Non-fatal — streak HUD will read stale values until next session.
  }

  // 5. Compute rank change. Subtract demotions so a session with both
  //    promotions and demotions reports the net effect, not just the gains.
  const totalLive = corpus.length;
  const preRank = rankFor(preMasteredCount, totalLive).rank;
  const postMasteredCount =
    preMasteredCount + newlyMastered.length - newlyDemoted.length;
  const postRank = rankFor(postMasteredCount, totalLive).rank;
  const rankChanged = preRank.key !== postRank.key;

  // 6. Find the user's compagnie (if any) and write feed events.
  const { data: memberRow } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberRow?.compagnie_id) {
    const compagnieId = memberRow.compagnie_id;

    // a) one feed_event per newly-mastered quote
    for (const quoteId of newlyMastered) {
      const { error: feedErr } = await supabase.from("feed_events").insert({
        compagnie_id: compagnieId,
        actor_id: user.id,
        kind: "mastery",
        payload: {
          quote_id: quoteId,
          score: body.correct_count,
        },
      });
      if (feedErr) {
        console.warn("[/api/session] feed_event insert failed", {
          kind: "mastery",
          quoteId,
          error: feedErr,
        });
      }
    }

    // b) a rank-up event when the rank crossed.
    if (rankChanged) {
      const { error: feedErr } = await supabase.from("feed_events").insert({
        compagnie_id: compagnieId,
        actor_id: user.id,
        kind: "rank",
        payload: {
          from: preRank.key,
          to: postRank.key,
        },
      });
      if (feedErr) {
        console.warn("[/api/session] feed_event insert failed", {
          kind: "rank",
          error: feedErr,
        });
      }
    }

    // c) a generic 'ration' event when the session was completed.
    if (completed) {
      const { error: feedErr } = await supabase.from("feed_events").insert({
        compagnie_id: compagnieId,
        actor_id: user.id,
        kind: "ration",
        payload: {
          ration_id: body.ration_id,
          score: body.correct_count,
          total: body.total_count,
        },
      });
      if (feedErr) {
        console.warn("[/api/session] feed_event insert failed", {
          kind: "ration",
          error: feedErr,
        });
      }
    }
  }

  const response: PostSessionResponse = {
    session_id: sessionRow.id,
    streak_after: streakAfter,
    rank_changed: rankChanged,
    newly_mastered: newlyMastered,
    ...(rankChanged
      ? {
          new_rank: {
            key: postRank.key as RankKey,
            name: postRank.name,
          },
        }
      : {}),
  };

  return NextResponse.json(response);
}
