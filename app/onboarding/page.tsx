/**
 * /onboarding — 4-card serment flow.
 *
 * Server component checks auth + bounces if already onboarded.
 * Real flow lives in OnboardingFlow (client) which orchestrates the
 * Zustand store + the 4 card components in /app/onboarding/cards/.
 *
 * Per the orchestrator's spec (NOT the prototype's exact framing — the
 * prototype's card 4 was a "create/join compagnie" router; we replace it
 * with a "ration hour + serment" card-pair because Wave 1b ships only
 * solo MVP, no compagnie create/join):
 *   1. VoiceCard       → pick voice_pref
 *   2. DemoCard        → mini cloze, no scoring (educational only)
 *   3. RationCard      → set ration_hour
 *   4. SermentCard     → final swear-in; PATCH /api/profile + redirect
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { OnboardingFlow } from "./OnboardingFlow";

export default async function OnboardingPage() {
  // ── Auth gate ──
  // No login → /login. Already onboarded → /. The middle case (logged in,
  // not onboarded) is what this page is for.
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/onboarding");
  }

  // For Wave 1b we don't read profile.has_onboarded from the DB yet —
  // the backend agent's PATCH /api/profile is being built in parallel.
  // The client-side flow is the source of truth here. Wave 1c will
  // server-side check has_onboarded too.
  return <OnboardingFlow />;
}
