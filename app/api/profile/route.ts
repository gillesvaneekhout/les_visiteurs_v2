import { NextResponse } from "next/server";
import { z } from "zod";

import type {
  GetProfileResponse,
  PatchProfileRequest,
  PatchProfileResponse,
  Profile,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";

// Cookies-based auth means this route depends on the request — never
// prerender it.
export const dynamic = "force-dynamic";

// =====================================================================
// /api/profile
//
// GET    — return the authenticated user's profile (auto-created on
//          signup by the handle_new_user trigger). If somehow missing,
//          fall back to schema defaults so the FE always has a usable
//          shape; we log a warning so the orchestrator notices.
//
// PATCH  — update a whitelist of profile fields. Validates with Zod
//          mirroring the API contract in lib/api/types.ts. RLS policy
//          `profiles_update_self` enforces that the request actually
//          belongs to the authenticated user.
// =====================================================================

const VOICE_PREF = ["jacquouille", "godefroy", "mute"] as const;

// Mirror PatchProfileRequest. Each field is optional; we intentionally
// don't accept arbitrary keys (Zod's .strict() would reject unknown
// properties — we use that to fail fast on typos).
const patchSchema = z
  .object({
    display_name: z.string().min(1).max(40).optional(),
    devise: z.string().max(80).nullable().optional(),
    favorite_character: z.string().max(40).nullable().optional(),
    voice_pref: z.enum(VOICE_PREF).optional(),
    notifs_on: z.boolean().optional(),
    ration_hour: z.number().int().min(0).max(23).optional(),
    has_onboarded: z.boolean().optional(),
    // avatar_url: full public URL returned by Supabase Storage after
    // a successful upload to the `avatars` bucket (see migration 0014).
    // Length capped to a sane URL length — Supabase URLs run ~100-200
    // chars typically. Nullable so users can clear their avatar back
    // to the character portrait fallback.
    avatar_url: z.string().url().max(500).nullable().optional(),
  })
  .strict();

export async function GET() {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, display_name, devise, favorite_character, voice_pref, notifs_on, ration_hour, has_onboarded, avatar_url"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    console.error("[/api/profile GET] read failed", { error });
    return NextResponse.json(
      { error: "internal", message: "Lecture du profil impossible." },
      { status: 500 }
    );
  }

  if (!data) {
    console.warn(
      "[/api/profile GET] profile row missing for authed user; the handle_new_user trigger should have created it",
      { userId: user.id }
    );
    // Defensive fallback — return schema defaults so the FE keeps working.
    const fallback: Profile = {
      id: user.id,
      display_name:
        (user.user_metadata?.display_name as string | undefined) ??
        (user.email?.split("@")[0] ?? "Visiteur"),
      devise: null,
      favorite_character: null,
      voice_pref: "jacquouille",
      notifs_on: true,
      ration_hour: 20,
      has_onboarded: false,
      avatar_url: null,
    };
    return NextResponse.json<GetProfileResponse>(fallback);
  }

  // Cast through Profile because voice_pref is TEXT in DB but a literal
  // union in the API contract — DB is the source of truth at runtime,
  // contract is the interface.
  return NextResponse.json<GetProfileResponse>(data as unknown as Profile);
}

export async function PATCH(request: Request) {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "bad_request", message: "JSON invalide." },
      { status: 400 }
    );
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "validation",
        message: "Champ invalide ou inconnu.",
        details: parsed.error.flatten(),
      },
      { status: 400 }
    );
  }

  const update = parsed.data as PatchProfileRequest;

  // Empty patch is a no-op; return current profile to keep API consistent.
  if (Object.keys(update).length === 0) {
    const { data, error } = await supabase
      .from("profiles")
      .select(
        "id, display_name, devise, favorite_character, voice_pref, notifs_on, ration_hour, has_onboarded, avatar_url"
      )
      .eq("id", user.id)
      .single();
    if (error || !data) {
      return NextResponse.json(
        { error: "internal", message: "Lecture du profil impossible." },
        { status: 500 }
      );
    }
    return NextResponse.json<PatchProfileResponse>(
      data as unknown as Profile
    );
  }

  // UPSERT instead of UPDATE so the request still succeeds when the
  // profile row is somehow missing (e.g. a manual data wipe to reset
  // an account, or a missed handle_new_user trigger). Without this,
  // the UPDATE finds no row → 500 "Mise à jour refusée." mid-onboarding.
  //
  // We pre-fill `display_name` because it's NOT NULL in the schema and
  // not always part of the patch payload. The patch override wins when
  // present, so the ON CONFLICT branch correctly applies updates to
  // existing rows.
  const fallbackName =
    (user.user_metadata?.display_name as string | undefined) ??
    (user.email?.split("@")[0] ?? "Visiteur");

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      { id: user.id, display_name: fallbackName, ...update },
      { onConflict: "id" }
    )
    .select(
      "id, display_name, devise, favorite_character, voice_pref, notifs_on, ration_hour, has_onboarded, avatar_url"
    )
    .single();

  if (error) {
    console.error("[/api/profile PATCH] upsert failed", { error });
    return NextResponse.json(
      { error: "internal", message: "Mise à jour refusée." },
      { status: 500 }
    );
  }

  return NextResponse.json<PatchProfileResponse>(
    data as unknown as Profile
  );
}
