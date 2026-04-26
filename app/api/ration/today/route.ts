import { NextResponse } from "next/server";

import type { GetRationTodayResponse } from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { buildRationFor, dateKeyInTz } from "@/lib/server/ration-builder";

// Force this route to be dynamically rendered. Next.js otherwise tries
// to prerender it at build time, which fails because we read cookies via
// the Supabase server client.
export const dynamic = "force-dynamic";

// =====================================================================
// GET /api/ration/today
//
// Returns today's ration for the authed user. Logic:
//   1. Resolve "today" in Europe/Paris (the trip is in France).
//   2. Determine scope:
//        - If the user belongs to a compagnie, return that compagnie's
//          ration (uniform across members, built by the cron at 04:00 UTC).
//        - Otherwise: solo ration. Build inline if missing.
//   3. Compute already_completed by checking sessions for THIS user and
//      the resolved ration_id today.
//
// COMPAGNIE 404 PATH
//   If a user is in a compagnie but the cron hasn't produced today's
//   ration yet, we fall back to inline-build using the admin client (the
//   ration table has no INSERT policy for end users — reads are policied
//   but writes go through service-role). This also unblocks day-0 before
//   the cron has run.
// =====================================================================

const TIMEZONE = "Europe/Paris";

export async function GET() {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  const today = dateKeyInTz(new Date(), TIMEZONE);

  // 1. Find the user's compagnie (if any).
  const { data: memberRow, error: memberErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberErr) {
    console.error("[/api/ration/today] reading compagnie_members failed", {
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

  // 2. Build (or read) the ration for today. Ration writes need to bypass
  //    RLS (table has no end-user INSERT policy), so we use the admin
  //    client for the write path. Reads via the user-bound client are
  //    fine and respect the SELECT policy.
  let ration_id: number;
  let ration_quote_ids: string[];
  let ration_theme: string | null;
  let ration_date: string;
  try {
    const admin = createSupabaseAdminClient();
    const built = await buildRationFor(admin, scope, today);
    ration_id = built.ration_id;
    ration_quote_ids = built.quote_ids;
    ration_theme = built.theme;
    ration_date = built.date;
  } catch (err) {
    console.error("[/api/ration/today] buildRationFor failed", { err });
    return NextResponse.json(
      {
        error: "internal",
        message: "Impossible de préparer la ration du jour.",
      },
      { status: 500 }
    );
  }

  // 3. Has THIS user already submitted a session for this ration?
  const { count, error: sessionErr } = await supabase
    .from("sessions")
    .select("*", { count: "exact", head: true })
    .eq("user_id", user.id)
    .eq("ration_id", ration_id);

  if (sessionErr) {
    console.error("[/api/ration/today] sessions count failed", {
      error: sessionErr,
    });
    // Soft-fail to false rather than 500 — the FE shouldn't block on this.
  }

  const alreadyCompleted = (count ?? 0) > 0;

  const response: GetRationTodayResponse = {
    ration_id,
    date: ration_date,
    theme: ration_theme,
    quote_ids: ration_quote_ids,
    already_completed: alreadyCompleted,
  };

  return NextResponse.json(response);
}
