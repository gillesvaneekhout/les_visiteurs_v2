import { NextResponse } from "next/server";

import type { GetRationTodayResponse } from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  dateKeyInTz,
  regenerateRationFor,
} from "@/lib/server/ration-builder";

// Cookie-based auth means dynamic; never prerender.
export const dynamic = "force-dynamic";

// =====================================================================
// POST /api/ration/regenerate
//
// Wave 7d — friend-fun-and-progress pass.
//
// Why this route exists
// ---------------------
// The daily ration is keyed (user, date) so a player who replays today
// gets the SAME 6 quotes every time — by design, but Gilles' friends
// hit it as a frustration ("did three of exactly the same rations").
// This endpoint regenerates today's quote_ids in place: same
// ration_id, same date, fresh content.
//
// Why in-place rather than DELETE+INSERT
//   - The sessions table FK-references ration_id with ON DELETE
//     CASCADE; deleting the row would wipe the player's session
//     history (XP, mastery rows survive but the streak audit trail
//     gets messy).
//   - Keeping the same ration_id means streak / already_completed
//     logic continues to work seamlessly. Once the user has played
//     today's ration once, hitting "Nouvelle ration" lets them play
//     again — the FIRST play already counted toward their streak,
//     subsequent plays are pure practice + mastery progression.
//
// Streak/XP not double-counted
//   - already_completed in /api/ration/today is computed by checking
//     for ANY session row referencing this ration_id by this user.
//     Once the first session lands, replays will have
//     already_completed = true; the streak credit only fires for the
//     first session of the day (streaks are computed per-day in
//     streaks.ts). So players can grind variety without inflating
//     the leaderboard.
// =====================================================================

const TIMEZONE = "Europe/Paris";

export async function POST() {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  const today = dateKeyInTz(new Date(), TIMEZONE);

  // Resolve scope (solo vs compagnie) — same logic as /api/ration/today.
  // For compagnie scope we deliberately allow regeneration too: it
  // refreshes the entire compagnie's daily ration. That's a feature
  // for shared playthroughs ("on en refait une autre ?"), not a bug.
  // If a compagnie disagreement emerges later, gate this on leader
  // role in compagnie_members.
  const { data: memberRow, error: memberErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberErr) {
    console.error("[/api/ration/regenerate] reading compagnie_members failed", {
      error: memberErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Compagnie introuvable." },
      { status: 500 }
    );
  }

  const scope = memberRow
    ? ({ kind: "compagnie", compagnieId: memberRow.compagnie_id } as const)
    : ({ kind: "solo", userId: user.id } as const);

  // Use admin client for the UPDATE — rations table has no end-user
  // write policy. Reads through the user-bound client respect RLS.
  let ration_id: number;
  let ration_quote_ids: string[];
  let ration_theme: string | null;
  let ration_date: string;
  try {
    const admin = createSupabaseAdminClient();
    const refreshed = await regenerateRationFor(admin, scope, today);
    ration_id = refreshed.ration_id;
    ration_quote_ids = refreshed.quote_ids;
    ration_theme = refreshed.theme;
    ration_date = refreshed.date;
  } catch (err) {
    console.error("[/api/ration/regenerate] regenerateRationFor failed", {
      err,
    });
    return NextResponse.json(
      {
        error: "internal",
        message: "Impossible de tirer une nouvelle ration.",
      },
      { status: 500 }
    );
  }

  // already_completed semantics — same as /api/ration/today. If the
  // user already played today's ration (any prior quote set), the
  // streak credit has already fired; this regenerated set is bonus
  // play. Reflect that honestly so the FE doesn't show "first run
  // bonus" copy on a replay.
  const { count } = await supabase
    .from("sessions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("ration_id", ration_id);

  const response: GetRationTodayResponse = {
    ration_id,
    date: ration_date,
    theme: ration_theme,
    quote_ids: ration_quote_ids,
    already_completed: (count ?? 0) > 0,
  };

  return NextResponse.json(response);
}
