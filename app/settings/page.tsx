/**
 * /settings — réglages du grimoire.
 *
 * Server component checks auth, then renders the SettingsForm client
 * component (which owns the form state + PATCH calls).
 */

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SettingsForm } from "./SettingsForm";

export default async function SettingsPage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/settings");
  }

  return <SettingsForm userEmail={user.email ?? null} />;
}
