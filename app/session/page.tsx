/**
 * /session — daily ration, 6-exercise loop.
 *
 * Per the boss-screen spec (screen-session.jsx):
 *   ExFragment → ExHalfPlusWho → ExCloze ×3 → ExType
 *
 * Server checks auth then renders the SessionRunner client component.
 * The runner reads the day's ration from useRationToday() (stubbed for
 * Wave 1b) and orchestrates the loop using the session-store.
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SessionRunner } from "./SessionRunner";

export default async function SessionPage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/session");
  }

  return <SessionRunner />;
}
