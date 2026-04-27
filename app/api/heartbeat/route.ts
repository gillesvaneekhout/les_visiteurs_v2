import { NextResponse } from "next/server";

import { requireUser } from "@/lib/server/auth";

// Cookie auth = dynamic; never prerender.
export const dynamic = "force-dynamic";

// =====================================================================
// POST /api/heartbeat
//
// Wave 7g — bumps the caller's profiles.last_active_at to NOW(). The
// FE pings this every ~60s while the tab is active so other clients
// (compagnie member lists, leaderboard) can render a live-presence
// green dot.
//
// Why a dedicated endpoint and not piggybacking on PATCH /api/profile
//   - Heartbeats fire frequently and shouldn't be conflated with
//     profile edits in logs / analytics.
//   - PATCH validates a Zod schema; an empty patch returns the row,
//     which would let us bump last_active_at as a side effect — but
//     that's fragile and ties heartbeat to "the upsert exists".
//
// Failure semantics
//   - Auth required. 401 if not signed in (won't happen — the FE
//     only calls this from authenticated layout).
//   - DB write failures are logged but the response is still 200 with
//     {ok:false}. The presence indicator is best-effort UX, not a
//     correctness signal — we don't want a transient DB hiccup to
//     surface as a toast in front of every user.
// =====================================================================

export async function POST() {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  const { error } = await supabase
    .from("profiles")
    .update({ last_active_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) {
    // Don't surface to the user; log and move on.
    console.warn("[/api/heartbeat] update failed", { error });
    return NextResponse.json({ ok: false });
  }

  return NextResponse.json({ ok: true });
}
