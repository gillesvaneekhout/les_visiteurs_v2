/**
 * /compagnie/join — Rejoindre une compagnie par code.
 *
 * Wave 2b. Server component does the auth gate; the form lives in
 * JoinCompagnieForm.
 *
 * Per prototype/screen-flows.jsx → CompagnieJoin.
 */

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { JoinCompagnieForm } from "./JoinCompagnieForm";

export default async function CompagnieJoinPage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=/compagnie/join");
  }

  return <JoinCompagnieForm />;
}
