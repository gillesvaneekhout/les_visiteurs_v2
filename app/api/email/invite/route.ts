import { NextResponse } from "next/server";
import { z } from "zod";

import type {
  PostEmailInviteRequest,
  PostEmailInviteResponse,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { sendEmail } from "@/lib/server/email";
import {
  inviteEmailSubject,
  renderInviteEmailHtml,
  renderInviteEmailText,
} from "@/lib/server/email-templates/invite";

// Cookie-based auth → never prerender.
export const dynamic = "force-dynamic";

// =====================================================================
// /api/email/invite
//
// POST — send a compagnie-invite email via Resend.
//
// Auth: requireUser() — caller must be signed in.
// Authz: caller must be a member of the compagnie referenced by
//        compagnie_id. We don't expose details of compagnies the user
//        isn't part of (RLS would also block it, but explicit check
//        gives a clean 403 instead of a "compagnie not found" 404).
//
// Graceful degrade:
//   When RESEND_API_KEY is unset, sendEmail() returns { skipped: true }.
//   We still 200 with `sent: false` so the FE can show a soft toast.
//   The build is in legacy / no-deploy mode and the key may not be
//   provisioned yet — the route is shipped behind this safety net so
//   the rest of the app keeps working.
//
// Validation:
//   - to: must be a syntactically valid email
//   - compagnie_id: UUID v4 shape
//
// Failure modes mapped to HTTP:
//   400 — JSON malformed, validation failed
//   401 — not authenticated (requireUser)
//   403 — authenticated but not a member of compagnie_id
//   404 — compagnie_id doesn't resolve to a row
//   500 — Resend rejected when key WAS set, or other infra failure
// =====================================================================

const postSchema = z
  .object({
    // Resend itself rejects malformed addresses, but Zod gives a clean
    // 400 here without a network round-trip. Trim before validating
    // because users routinely paste with surrounding whitespace.
    to: z.string().trim().email().max(254),
    compagnie_id: z.string().uuid(),
  })
  .strict();

export async function POST(request: Request) {
  // ─── Auth ───
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  // ─── Parse + validate body ───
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
        message: "Adresse e-mail ou identifiant de compagnie invalide.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const input = parsed.data as PostEmailInviteRequest;

  // ─── Authorisation: must be a member of compagnie_id ───
  // RLS already prevents reading compagnies/members rows the user
  // doesn't belong to. We check membership explicitly so the error is
  // a clear 403 (not a misleading 404). Two reads are intentional:
  // member row → compagnie row. Helper colocation in lib/server isn't
  // worth it for one route.
  const { data: membership, error: memberErr } = await supabase
    .from("compagnie_members")
    .select("compagnie_id")
    .eq("compagnie_id", input.compagnie_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (memberErr) {
    console.error("[/api/email/invite] membership check failed", {
      userId: user.id,
      compagnieId: input.compagnie_id,
      error: memberErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Vérification du feu impossible." },
      { status: 500 }
    );
  }

  if (!membership) {
    // Either the compagnie doesn't exist (RLS hides it) OR the user
    // isn't a member. We collapse both into 403 — leaking which is
    // which would be a small but real info-disclosure.
    return NextResponse.json(
      {
        error: "forbidden",
        message: "Tu n'es pas autour de ce feu, ribaud.",
      },
      { status: 403 }
    );
  }

  // ─── Hydrate the compagnie + the inviter's display_name ───
  const { data: compagnieRow, error: compErr } = await supabase
    .from("compagnies")
    .select("id, name, sigil, invite_code")
    .eq("id", input.compagnie_id)
    .single();

  if (compErr || !compagnieRow) {
    console.error("[/api/email/invite] compagnie read failed", {
      userId: user.id,
      compagnieId: input.compagnie_id,
      error: compErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Compagnie introuvable." },
      { status: 500 }
    );
  }

  // The inviter's display_name comes from their profile. Fall back to
  // "Un compagnon" if for any reason the profile row hasn't been
  // hydrated yet — better than emailing a literal `null`.
  const { data: inviterProfile, error: profErr } = await supabase
    .from("profiles")
    .select("display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profErr) {
    // Non-fatal — log + fall through to fallback.
    console.warn("[/api/email/invite] inviter profile read failed", {
      userId: user.id,
      error: profErr,
    });
  }
  const inviterDisplayName =
    inviterProfile?.display_name?.trim() || "Un compagnon";

  // ─── Build the join URL ───
  // Prefer NEXT_PUBLIC_APP_URL; if it's missing (shouldn't happen in
  // any environment but defensive against a misconfigured deploy), we
  // fall back to localhost:3000 so the link is at least syntactically
  // valid and a developer running locally can test the path.
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";
  const joinUrl = `${appUrl}/compagnie/join?code=${encodeURIComponent(
    compagnieRow.invite_code
  )}`;

  // ─── Render the template ───
  const html = renderInviteEmailHtml({
    inviter_display_name: inviterDisplayName,
    compagnie_name: compagnieRow.name,
    compagnie_sigil: compagnieRow.sigil,
    invite_code: compagnieRow.invite_code,
    join_url: joinUrl,
  });
  const text = renderInviteEmailText({
    inviter_display_name: inviterDisplayName,
    compagnie_name: compagnieRow.name,
    compagnie_sigil: compagnieRow.sigil,
    invite_code: compagnieRow.invite_code,
    join_url: joinUrl,
  });
  const subject = inviteEmailSubject(inviterDisplayName);

  // ─── Send ───
  // sendEmail() handles the no-key case internally and returns
  // { skipped: true }. Any other failure throws — we map it to 500.
  try {
    const result = await sendEmail({ to: input.to, subject, html, text });

    if (result.skipped) {
      // Graceful degrade — the dev/legacy-mode-without-key path. We
      // still 200 so the FE doesn't error-toast; the FE checks `sent`
      // and shows a "no email configured" hint when false.
      return NextResponse.json<PostEmailInviteResponse>({ sent: false });
    }

    return NextResponse.json<PostEmailInviteResponse>({
      sent: true,
      resend_id: result.id,
    });
  } catch (err) {
    console.error("[/api/email/invite] send failed", {
      userId: user.id,
      compagnieId: input.compagnie_id,
      to: input.to,
      err,
    });
    return NextResponse.json(
      {
        error: "email_send_failed",
        message: "L'email n'a pu partir. Recommence dans un instant.",
      },
      { status: 500 }
    );
  }
}
