/**
 * /login — magic-link auth landing.
 *
 * Two halves:
 *   1. Server Component (this file) — checks if the user is already
 *      logged in. If so, redirect to / so they don't see the login UI.
 *   2. Client Component (LoginForm) — owns the email input + OTP send,
 *      because supabase.auth.signInWithOtp() runs in the browser.
 *
 * Why server-first?
 *   Cheaper than rendering the form just to redirect on mount. A user
 *   navigating from a magic-link callback won't see a flash of "log in"
 *   before the redirect kicks in.
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  // Next.js 14 App Router shape — query string passed in as a record.
  searchParams: { error?: string; next?: string };
}) {
  // ── Server-side auth gate ──
  // If the user already has a session, bounce them to the home screen.
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    // Already logged in — go home (or to whatever ?next= says).
    redirect(searchParams.next ?? "/");
  }

  // We pass through `error` from the URL so the client can show a toast
  // when the magic-link callback fails (route handler redirects with
  // ?error=auth_callback_failed).
  return <LoginForm errorParam={searchParams.error ?? null} />;
}
