import { NextResponse } from "next/server";

import type { PostCompagnieJoinResponse } from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import {
  classifyHandle,
  CompagnieError,
  joinByCode,
} from "@/lib/server/compagnie";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

// =====================================================================
// POST /api/compagnie/[code]/join
//
// Join a compagnie via its 5-letter invite code. Errors:
//   400 — already_in_compagnie  (user already in some compagnie)
//   400 — compagnie_full        (target group has 5 members)
//   400 — validation             (handle isn't a 5-letter code)
//   404 — code_not_found        (no compagnie with that code)
//   500 — internal               (unexpected DB error)
//
// We don't accept a body — the code is in the URL path.
// =====================================================================

export async function POST(
  _request: Request,
  context: { params: { handle: string } }
) {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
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

  const admin = createSupabaseAdminClient();

  try {
    const compagnie = await joinByCode(
      supabase,
      admin,
      user.id,
      classified.code
    );
    return NextResponse.json<PostCompagnieJoinResponse>({ compagnie });
  } catch (err) {
    if (err instanceof CompagnieError) {
      // Map the domain failure to an HTTP status. We log all of them
      // because join is the most common point where users get stuck.
      const statusByReason: Record<string, number> = {
        already_in_compagnie: 400,
        compagnie_full: 400,
        code_not_found: 404,
        not_a_member: 400, // not produced by joinByCode, defensive
        code_collision_exhausted: 500,
        internal: 500,
      };
      const messageByReason: Record<string, string> = {
        already_in_compagnie:
          "Tu as déjà une compagnie. Lève le camp avant d'en rejoindre une autre.",
        compagnie_full:
          "La compagnie est au complet — cinq sceaux suffisent.",
        code_not_found: "Pas une compagnie sous ce sceau, ribaud.",
        not_a_member: "Pas une compagnie sous ce sceau, ribaud.",
        code_collision_exhausted:
          "Erreur interne. Recommence dans un instant.",
        internal: "Erreur interne. Recommence dans un instant.",
      };
      console.warn("[/api/compagnie/[code]/join] domain failure", {
        userId: user.id,
        code: classified.code,
        reason: err.reason,
      });
      return NextResponse.json(
        {
          error: err.reason,
          message: messageByReason[err.reason] ?? "Erreur interne.",
        },
        { status: statusByReason[err.reason] ?? 500 }
      );
    }
    console.error("[/api/compagnie/[code]/join] unexpected error", {
      userId: user.id,
      err,
    });
    return NextResponse.json(
      { error: "internal", message: "Rejoindre a échoué." },
      { status: 500 }
    );
  }
}
