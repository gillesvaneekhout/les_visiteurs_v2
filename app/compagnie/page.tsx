/**
 * /compagnie — Tableau d'honneur (the full leaderboard view).
 *
 * Wave 2b. Server component does the auth gate; the screen lives in
 * LeaderboardScreen.
 *
 * Per prototype/screen-extras.jsx → Leaderboard.
 *
 * If the user isn't in a compagnie, we redirect to "/" — no leaderboard
 * to show. The compagnie membership check happens client-side because
 * the API call is cookie-bound and we already paid for that round-trip
 * on the home page (TanStack Query cache reuses it).
 */

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { LeaderboardScreen } from "./LeaderboardScreen";

export default async function CompagniePage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=/compagnie");
  }

  return <LeaderboardScreen />;
}
