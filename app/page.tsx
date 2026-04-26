/**
 * / — home (Solo or Compagnie variant).
 *
 * Wave 1b shipped SoloHome. Wave 2b adds the compagnie variant. The
 * server component still does the auth gate; the actual
 * solo-vs-compagnie decision happens client-side in HomeRouter so
 * TanStack Query's cache survives across the choice (and so realtime
 * compagnie events can flip the screen instantly).
 *
 * Onboarding gate runs client-side inside SoloHome / CompagnieHome
 * (against useProfile). Wave 3 will hoist it server-side once the SSR
 * shape is stable.
 *
 * Why the branch lives here instead of in the existing SoloHome:
 *   We didn't want to rename SoloHome or thread compagnie state through
 *   it. Cleaner to keep the empty-seats SoloHome screen exactly as
 *   shipped and add a sibling CompagnieHome, with a tiny router on top.
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

import { HomeRouter } from "./HomeRouter";

export default async function HomePage() {
  // ── Auth gate ──
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return <HomeRouter />;
}
