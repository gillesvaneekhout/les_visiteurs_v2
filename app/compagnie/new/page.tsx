/**
 * /compagnie/new — Sceller une compagnie.
 *
 * Wave 2b. Server component does the auth gate; the form lives in the
 * client component CreateCompagnieForm.
 *
 * Per prototype/screen-flows.jsx → CompagnieCreate.
 */

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { CreateCompagnieForm } from "./CreateCompagnieForm";

export default async function CompagnieNewPage() {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?next=/compagnie/new");
  }

  return <CreateCompagnieForm />;
}
