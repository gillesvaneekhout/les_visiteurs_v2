/**
 * /profile/[userId] — La cape de messire (a single member's profile).
 *
 * Wave 2b. Server component does the auth gate; the screen lives in
 * ProfileScreen.
 *
 * Per prototype/screen-extras.jsx → Profile.
 *
 * Profile data sources:
 *   - For "my own" profile (userId === auth.uid): useProfile() reads
 *     /api/profile and we render an editable Modifier button → /settings.
 *   - For another member's profile (userId !== auth.uid): we look them
 *     up in the compagnie's member list (already cached via useCompagnie).
 *     This avoids a per-user GET endpoint we don't have yet.
 *
 * If the requested userId isn't in the user's compagnie AND isn't the
 * user themselves, we render a "Pas de blason ici" empty state — there
 * is no public profile lookup; you can only see your compagnie members.
 */

import { redirect } from "next/navigation";

import { createSupabaseServerClient } from "@/lib/supabase/server";

import { ProfileScreen } from "./ProfileScreen";

interface PageProps {
  params: { userId: string };
}

export default async function ProfilePage({ params }: PageProps) {
  const supabase = createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=/profile/${params.userId}`);
  }

  return (
    <ProfileScreen
      userId={params.userId}
      currentUserId={user.id}
    />
  );
}
