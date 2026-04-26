import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";

import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Server-side auth gate for protected route handlers.
 *
 * What it does
 *   - Builds a cookie-aware Supabase server client.
 *   - Calls `auth.getUser()` (which validates the JWT against the auth
 *     server, NOT just decodes it — important: `getSession()` would only
 *     read the cookie without checking signature/expiry).
 *   - Returns `{ user, supabase }` on success.
 *   - Throws a `Response` (401 JSON) on failure — route handlers can
 *     `try { await requireUser() } catch (r) { return r }` to bail out.
 *
 * Why throw a Response instead of returning { user: null }?
 *   - It forces every caller to deal with the unauthenticated case (you
 *     can't keep going with `user = null` accidentally).
 *   - The thrown value IS the response, so the catch block is just a
 *     return — no extra mapping.
 *
 * Usage
 *   export async function GET() {
 *     try {
 *       const { user, supabase } = await requireUser();
 *       // ... use user.id and supabase ...
 *     } catch (resp) {
 *       return resp as Response;
 *     }
 *   }
 */
export async function requireUser(): Promise<{
  user: User;
  supabase: ReturnType<typeof createSupabaseServerClient>;
}> {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    throw NextResponse.json(
      {
        error: "unauthenticated",
        message: "Pas une compagnie sous ce sceau, ribaud.",
      },
      { status: 401 }
    );
  }

  return { user, supabase };
}
