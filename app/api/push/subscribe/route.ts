import { NextResponse } from "next/server";
import { z } from "zod";

import type {
  DeletePushSubscribeRequest,
  DeletePushSubscribeResponse,
  PostPushSubscribeRequest,
  PostPushSubscribeResponse,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";

// =====================================================================
// /api/push/subscribe
//
// POST   — Upsert a push_subscriptions row for the calling user.
//          Body must match PostPushSubscribeRequest. (user_id, endpoint)
//          is unique → repeated calls just refresh keys + user_agent.
//
// DELETE — Remove the row for `endpoint` (caller must be its owner).
//          Used when the user disables push in settings or the SW's
//          pushsubscriptionchange handler retires a stale endpoint.
// =====================================================================

// All handlers depend on cookies — never prerender.
export const dynamic = "force-dynamic";

// ─── POST validation: mirrors PostPushSubscribeRequest in lib/api/types.ts.
//
// Endpoints are URLs of the push service (e.g. https://fcm.googleapis.com/...
// for Chrome). We bound them at 1024 chars — tighter than RFC 7230's
// no-formal-limit but more than enough; FCM endpoints land near 200.
//
// `keys` are base64url-encoded ECDH public key + auth secret. We don't
// validate their lengths because the W3C Push API spec allows
// implementation variance; the worst case if they're bogus is the
// later web-push call fails, which is the same as a 410 from a
// genuine subscription gone bad. We just check they're non-empty
// strings.
const postSchema = z
  .object({
    endpoint: z.string().url().max(1024),
    keys: z
      .object({
        p256dh: z.string().min(1).max(256),
        auth: z.string().min(1).max(128),
      })
      .strict(),
    user_agent: z.string().max(500).optional(),
  })
  .strict();

const deleteSchema = z
  .object({
    endpoint: z.string().url().max(1024),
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
        message: "Souscription au héraut invalide.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data as PostPushSubscribeRequest;

  // Upsert on (user_id, endpoint) — the partial unique constraint in
  // migration 0008 lets us call this from the SW's
  // pushsubscriptionchange handler without worrying about duplicates.
  // We pass the user_id explicitly even though RLS will check it,
  // because the WITH CHECK uses auth.uid() and we want the row to
  // carry the matching uid.
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert(
      {
        user_id: user.id,
        endpoint: input.endpoint,
        keys: input.keys,
        user_agent: input.user_agent ?? null,
        last_used_at: new Date().toISOString(),
      },
      { onConflict: "user_id,endpoint" }
    );

  if (error) {
    console.error("[/api/push/subscribe POST] upsert failed", {
      userId: user.id,
      error,
    });
    return NextResponse.json(
      { error: "internal", message: "Le héraut n'a pu être inscrit." },
      { status: 500 }
    );
  }

  return NextResponse.json<PostPushSubscribeResponse>({ ok: true });
}

export async function DELETE(request: Request) {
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

  const parsed = deleteSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation",
        message: "Endpoint invalide.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data as DeletePushSubscribeRequest;

  // Hard delete — the row is small and the user explicitly asked us
  // to forget the device. RLS scopes the delete to the calling user's
  // own rows so we don't risk wiping someone else's by endpoint
  // collision.
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", input.endpoint);

  if (error) {
    console.error("[/api/push/subscribe DELETE] delete failed", {
      userId: user.id,
      error,
    });
    return NextResponse.json(
      { error: "internal", message: "Le héraut n'a pu être renvoyé." },
      { status: 500 }
    );
  }

  return NextResponse.json<DeletePushSubscribeResponse>({ ok: true });
}
