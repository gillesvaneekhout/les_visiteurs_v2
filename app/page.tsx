/**
 * / — Solo home (Wave 1b).
 *
 * Server component does:
 *   1. Auth gate — no session → /login
 *   2. Onboarding gate — has_onboarded === false → /onboarding
 *   3. Render the SoloHome client component
 *
 * For Wave 1b the onboarding gate uses the stub useProfile() in the
 * client. Wave 1c will check profile.has_onboarded server-side too,
 * since the backend will be live by then.
 *
 * Per design_handoff_grimoire/prototype/screen-solo.jsx: hero card with
 * today's ration, then a dotted-empty-seats "La Compagnie" block, then a
 * 3-bullet "what you unlock by joining" section.
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SoloHome } from "./SoloHome";

export default async function HomePage() {
  // ── Auth gate ──
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  // Onboarding gate is enforced client-side in Wave 1b (against the
  // useProfile stub). Wave 1c will read from the real backend here so
  // unauthenticated/un-onboarded users never see the home flash.
  return <SoloHome />;
}
