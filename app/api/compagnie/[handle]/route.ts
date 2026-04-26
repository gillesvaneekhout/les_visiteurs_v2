import { NextResponse } from "next/server";

import type { GetCompagniePreviewResponse } from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { classifyHandle } from "@/lib/server/compagnie";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// Cookies-based auth on every request → never prerender.
export const dynamic = "force-dynamic";

// =====================================================================
// GET /api/compagnie/[code]
//
// Preview a compagnie by its 5-letter invite code. Returns:
//   - name, sigil, ration_hour, member_count
//   - whether the authed user is already a member
//
// We deliberately DO NOT leak member identities here. The preview is
// used by the "S'asseoir au feu" join screen — the caller hasn't
// committed to joining yet, and revealing who's in the group could be
// considered a privacy disclosure (the leaderboard is the authed-only
// path for member identities).
//
// SHARED [handle] SEGMENT
//   Next.js can't have `[code]` and `[id]` siblings. We use a single
//   `[handle]` slot and disambiguate at runtime via classifyHandle().
//   Preview only accepts the CODE shape — UUIDs return 400. The
//   /[handle]/leaderboard and /[handle]/feed sub-routes accept the ID
//   shape for the same reason in reverse.
//
// AUTH
//   We require an authed user even for the preview, because:
//     a) is_member depends on the authed user,
//     b) bots / unauthed scrapers shouldn't be able to enumerate codes.
//   The compagnies SELECT policy is members-only, so we use the admin
//   client here (the user isn't a member yet, by definition).
// =====================================================================

export async function GET(
  _request: Request,
  context: { params: { handle: string } }
) {
  let user;
  try {
    ({ user } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  const classified = classifyHandle(context.params.handle);
  if (!classified || classified.kind !== "code") {
    return NextResponse.json(
      {
        error: "validation",
        message: "Format de code invalide. Attendu : 5 lettres majuscules.",
      },
      { status: 400 }
    );
  }
  const code = classified.code;

  const admin = createSupabaseAdminClient();

  // 1. Lookup the compagnie by invite code. Admin client bypasses RLS
  //    because the user isn't a member yet (so the cookie-bound client
  //    would return nothing).
  const { data: compagnie, error: lookupErr } = await admin
    .from("compagnies")
    .select("id, name, sigil, ration_hour")
    .eq("invite_code", code)
    .maybeSingle();

  if (lookupErr) {
    console.error("[/api/compagnie/[code] GET] lookup failed", {
      code,
      error: lookupErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Lecture impossible." },
      { status: 500 }
    );
  }

  if (!compagnie) {
    return NextResponse.json(
      {
        error: "code_not_found",
        message: "Pas une compagnie sous ce sceau, ribaud.",
      },
      { status: 404 }
    );
  }

  // 2. Count members (also via admin client — non-member can't see
  //    compagnie_members rows under RLS).
  const { count: memberCount, error: countErr } = await admin
    .from("compagnie_members")
    .select("*", { count: "exact", head: true })
    .eq("compagnie_id", compagnie.id);

  if (countErr) {
    console.error("[/api/compagnie/[code] GET] count failed", {
      code,
      error: countErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Comptage impossible." },
      { status: 500 }
    );
  }

  // 3. Is the user already a member? Using head:true select gives us
  //    a count without pulling rows.
  const { count: meCount, error: meErr } = await admin
    .from("compagnie_members")
    .select("*", { count: "exact", head: true })
    .eq("compagnie_id", compagnie.id)
    .eq("user_id", user.id);

  if (meErr) {
    console.error("[/api/compagnie/[code] GET] me-count failed", {
      code,
      userId: user.id,
      error: meErr,
    });
    // Non-fatal — assume not a member rather than 500.
  }

  const response: GetCompagniePreviewResponse = {
    compagnie: {
      id: compagnie.id,
      name: compagnie.name,
      sigil: compagnie.sigil,
      ration_hour: compagnie.ration_hour,
    },
    member_count: memberCount ?? 0,
    is_member: (meCount ?? 0) > 0,
  };

  return NextResponse.json(response);
}
