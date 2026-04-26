/**
 * useVoicePrefSync — keep the audio player's voice_pref in sync with
 * the user's profile.
 *
 * Why a hook (not just a side-effect in useProfile)
 * ─────────────────────────────────────────────────
 *   useProfile is a pure React Query consumer — it shouldn't reach
 *   sideways into the audio module. Wrapping the sync in its own
 *   hook keeps that boundary clean: anything that wants the player
 *   to honour the user's pref imports this hook from
 *   `@/lib/audio/useVoicePrefSync` and the dependency is explicit.
 *
 * Where to mount
 * ──────────────
 *   On any screen where audio could play. In practice that's:
 *     - SessionRunner (the main place audio fires)
 *     - Outro (which also fires audio on mount)
 *
 *   Calling it on every page that loads the profile is fine — the
 *   underlying setVoicePref is idempotent and cheap.
 */

"use client";

import { useEffect } from "react";
import { useProfile } from "@/lib/hooks/useProfile";
import { setVoicePref } from "@/lib/audio/player";

export function useVoicePrefSync() {
  const { data: profile } = useProfile();

  // When the profile arrives or its voice_pref changes, push it down
  // to the audio player. The player module holds the value globally
  // (it's UI plumbing, not view state) so this is the only place we
  // need to wire.
  //
  // Defaults to 'jacquouille' inside the player when the profile
  // isn't loaded yet — matches the schema default in
  // supabase/migrations/0002_tables.sql.
  useEffect(() => {
    if (profile?.voice_pref) {
      setVoicePref(profile.voice_pref);
    }
  }, [profile?.voice_pref]);
}
