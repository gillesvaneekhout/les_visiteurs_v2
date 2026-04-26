import { NextResponse } from "next/server";
import { z } from "zod";

import type {
  PostPushTestRequest,
  PostPushTestResponse,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { sendPushToUser } from "@/lib/server/push";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

// =====================================================================
// /api/push/test
//
// POST — Send a single push to the calling user's own subscriptions.
//        Useful for the developer/owner to verify their phone receives
//        notifications without waiting for the cron tick. Rate-limited
//        only by the OS push services themselves; we trust the auth
//        cookie to keep this from being abused.
//
//        Body (optional): { title?, body? } — both default to a friendly
//        placeholder so a curl with an empty body still does something
//        useful in the wild.
// =====================================================================

export const dynamic = "force-dynamic";

const postSchema = z
  .object({
    title: z.string().min(1).max(80).optional(),
    body: z.string().min(1).max(240).optional(),
  })
  .strict();

export async function POST(request: Request) {
  let user;
  try {
    ({ user } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  let raw: unknown = {};
  // Accept empty body — { title, body } are optional.
  try {
    const text = await request.text();
    if (text.trim().length > 0) {
      raw = JSON.parse(text);
    }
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
        message: "Test du héraut invalide.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data as PostPushTestRequest;

  // Why the admin client here?
  //   sendPushToUser reads push_subscriptions and updates last_used_at
  //   / deletes 410-Gone rows. Self-only RLS means the user's own
  //   cookie-bound client could do the read + update, but the admin
  //   client gives us a uniform path with the cron handler (also uses
  //   admin) and avoids a future refactor when we add an "ops can
  //   send a test push to anyone" admin tool.
  const admin = createSupabaseAdminClient();

  try {
    const result = await sendPushToUser(admin, user.id, {
      title: input.title ?? "Le Grimoire de Montmirail",
      body:
        input.body ??
        "Test du héraut. Si tu vois ceci, le sceau tient.",
      url: "/",
    });

    console.info("[/api/push/test POST] sent", {
      userId: user.id,
      sent: result.sent,
      cleaned_up: result.cleaned_up,
      errors: result.errors,
    });

    return NextResponse.json<PostPushTestResponse>({
      sent: result.sent,
    });
  } catch (err) {
    console.error("[/api/push/test POST] failed", { userId: user.id, err });
    return NextResponse.json(
      { error: "internal", message: "Le héraut n'a pu sonner." },
      { status: 500 }
    );
  }
}
