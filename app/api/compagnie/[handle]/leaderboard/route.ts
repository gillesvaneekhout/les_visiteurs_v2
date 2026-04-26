import { NextResponse } from "next/server";

import type {
  GetCompagnieLeaderboardResponse,
  LeaderboardSort,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { classifyHandle } from "@/lib/server/compagnie";
import { computeLeaderboard } from "@/lib/server/leaderboard";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// =====================================================================
// GET /api/compagnie/[id]/leaderboard?sort=xp|streak|mastered
//
// Ranks the members of the compagnie by the requested sort. Defaults
// to "xp" if absent or invalid.
//
// AUTH GATE
//   The caller must be a member of the compagnie. We enforce this with
//   a quick membership read via the cookie-bound client (RLS makes it
//   self-only — if we can't see our own row, we're not in the group).
//
// XP RULE — see lib/server/leaderboard.ts. Wave 2a uses
//   xp = SUM(sessions.correct_count) per user.
// =====================================================================

const VALID_SORTS = ["xp", "streak", "mastered"] as const;

export async function GET(
  request: Request,
  context: { params: { handle: string } }
) {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  // Handle must be a UUID — leaderboard is keyed by id, not by code.
  const classified = classifyHandle(context.params.handle);
  if (!classified || classified.kind !== "id") {
    return NextResponse.json(
      {
        error: "validation",
        message: "Identifiant de compagnie invalide.",
      },
      { status: 400 }
    );
  }

  const compagnieId = classified.id;

  // Parse ?sort=
  const url = new URL(request.url);
  const rawSort = url.searchParams.get("sort");
  const sort: LeaderboardSort = (
    VALID_SORTS as readonly string[]
  ).includes(rawSort ?? "")
    ? (rawSort as LeaderboardSort)
    : "xp";

  // Membership gate. Under RLS, compagnie_members SELECT is filtered
  // by is_compagnie_member(compagnie_id, auth.uid()). If we get a row
  // back, we're a member. If not, we 403.
  const { data: myMembership, error: mErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("compagnie_id", compagnieId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (mErr) {
    console.error("[/api/compagnie/[id]/leaderboard] membership check failed", {
      compagnieId,
      userId: user.id,
      error: mErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Lecture impossible." },
      { status: 500 }
    );
  }
  if (!myMembership) {
    return NextResponse.json(
      {
        error: "forbidden",
        message: "Tu n'es point membre de cette compagnie.",
      },
      { status: 403 }
    );
  }

  // Compute the leaderboard. Uses the admin client for self-only
  // tables (sessions/streaks/mastery) — see lib/server/leaderboard.ts.
  const admin = createSupabaseAdminClient();
  try {
    const entries = await computeLeaderboard(
      supabase,
      admin,
      compagnieId,
      sort
    );
    const response: GetCompagnieLeaderboardResponse = { sort, entries };
    return NextResponse.json(response);
  } catch (err) {
    console.error("[/api/compagnie/[id]/leaderboard] compute failed", {
      compagnieId,
      err,
    });
    return NextResponse.json(
      { error: "internal", message: "Classement impossible." },
      { status: 500 }
    );
  }
}
