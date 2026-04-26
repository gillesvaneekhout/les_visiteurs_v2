import { NextResponse } from "next/server";
import { z } from "zod";

import type {
  DeleteCompagnieResponse,
  GetCompagnieResponse,
  PostCompagnieRequest,
  PostCompagnieResponse,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import {
  CompagnieError,
  createCompagnie,
  getMyCompagnie,
  leaveCompagnie,
} from "@/lib/server/compagnie";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// All three handlers depend on cookies → don't prerender.
export const dynamic = "force-dynamic";

// =====================================================================
// /api/compagnie
//
// GET    — Returns the authed user's compagnie + members[]. Returns
//          {compagnie:null, members:[]} when the user is not in any.
//
// POST   — Creates a new compagnie. The authed user becomes the leader
//          via the handle_new_compagnie trigger. Body must match
//          PostCompagnieRequest. Generates the invite_code via SQL RPC
//          with retry-on-collision (up to 5 tries — see
//          lib/server/compagnie.INVITE_CODE_MAX_RETRIES).
//
// DELETE — Authed user leaves their compagnie.
//          Branches:
//            • last member → also delete the compagnie row.
//            • last leader (others remain) → promote the oldest-joined
//              member to leader (atomic, via SQL function).
//            • regular member → just unhook.
// =====================================================================

// ─── POST validation: mirrors PostCompagnieRequest in lib/api/types.ts.
//
// Sigil is constrained to a small set so we don't render arbitrary text;
// the design tokens reserve a curated palette of glyphs. We accept a
// short string (1-8 chars) to leave headroom for two-codepoint emojis
// (some sigils use ZWJ sequences).
const postSchema = z
  .object({
    name: z.string().min(2).max(40),
    sigil: z.string().min(1).max(8),
    ration_hour: z.number().int().min(0).max(23),
  })
  .strict();

export async function GET() {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  try {
    const result = await getMyCompagnie(supabase, user.id);
    return NextResponse.json<GetCompagnieResponse>(result);
  } catch (err) {
    console.error("[/api/compagnie GET] failed", { userId: user.id, err });
    return NextResponse.json(
      { error: "internal", message: "Compagnie introuvable." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  // Parse + validate body.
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
        message: "Données de compagnie invalides.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  // One-compagnie-per-user invariant. We could let the trigger reject
  // it (the (compagnie_id, user_id) PK on compagnie_members would trip
  // when handle_new_compagnie fires) but checking up-front gives a
  // clean error AND avoids leaving a half-orphaned compagnies row.
  const { data: existing, error: existingErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (existingErr) {
    console.error("[/api/compagnie POST] membership check failed", {
      userId: user.id,
      error: existingErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Compagnie introuvable." },
      { status: 500 }
    );
  }
  if (existing) {
    return NextResponse.json(
      {
        error: "already_in_compagnie",
        message:
          "Tu as déjà une compagnie. Lève le camp avant d'en sceller une autre.",
      },
      { status: 400 }
    );
  }

  const input = parsed.data as PostCompagnieRequest;

  try {
    const compagnie = await createCompagnie(supabase, user.id, input);
    return NextResponse.json<PostCompagnieResponse>({ compagnie });
  } catch (err) {
    if (err instanceof CompagnieError) {
      console.error("[/api/compagnie POST] create failed", {
        userId: user.id,
        reason: err.reason,
        message: err.message,
      });
      // code_collision_exhausted is "infrastructure smell" — return 500
      // so monitoring picks it up. Any other domain error here is a bug.
      return NextResponse.json(
        {
          error: err.reason,
          message:
            "La compagnie n'a pu être scellée. Recommence dans un instant.",
        },
        { status: 500 }
      );
    }
    console.error("[/api/compagnie POST] unexpected error", {
      userId: user.id,
      err,
    });
    return NextResponse.json(
      { error: "internal", message: "La compagnie n'a pu être scellée." },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  // The leave flow needs the admin client for two narrow ops:
  //   - reading compagnie_members across the whole compagnie post-delete
  //     (RLS no longer applies to us once our row is gone),
  //   - calling promote_oldest_member_to_leader (SECURITY DEFINER RPC),
  //   - deleting the compagnie row when we're the last member.
  const admin = createSupabaseAdminClient();

  try {
    const result = await leaveCompagnie(supabase, admin, user.id);
    // Light log line so the orchestrator can spot disbands and leader
    // transfers in production logs without instrumenting elsewhere.
    console.info("[/api/compagnie DELETE] left compagnie", {
      userId: user.id,
      compagnieId: result.compagnie_id,
      disbanded: result.disbanded,
      promotedUserId: result.promoted_user_id,
    });
    return NextResponse.json<DeleteCompagnieResponse>({ ok: true });
  } catch (err) {
    if (err instanceof CompagnieError && err.reason === "not_a_member") {
      return NextResponse.json(
        {
          error: "not_a_member",
          message: "Tu n'es dans aucune compagnie, ribaud.",
        },
        { status: 400 }
      );
    }
    console.error("[/api/compagnie DELETE] failed", {
      userId: user.id,
      err,
    });
    return NextResponse.json(
      { error: "internal", message: "Lever le camp a échoué." },
      { status: 500 }
    );
  }
}
