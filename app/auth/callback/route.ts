import { createSupabaseServerClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

/**
 * Magic link callback — Supabase redirects here after the user clicks the
 * email link. We exchange the code for a session, then bounce them to the
 * `next` URL (or / if not specified).
 *
 * Flow:
 *   1. User asks for login on /login → server calls supabase.auth.signInWithOtp
 *   2. Email lands in inbox with link to /auth/callback?code=...
 *   3. This route runs supabase.auth.exchangeCodeForSession(code)
 *   4. Cookies get set, user is redirected to `next` (e.g. / or /onboarding)
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/";

  if (code) {
    const supabase = createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Auth failed — send them back to login with an error flag so we can show a toast.
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
