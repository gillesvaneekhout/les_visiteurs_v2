/**
 * useProfile / useUpdateProfile — read + patch the current user's profile.
 *
 * Wave 1b: STUB. The /onboarding and /settings screens both write
 * profile fields (voice_pref, ration_hour, has_onboarded). The backend
 * is being built in parallel; for now these calls return shaped fixtures.
 *
 * Wave 1c will swap to real fetch('/api/profile') for both verbs.
 *
 * Why two hooks in one file?
 *   They share the same cache key ('profile' singleton for the current
 *   user). Mutating refreshes the read. Keeping both here means no
 *   stale-cache foot-guns.
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  GetProfileResponse,
  PatchProfileRequest,
  PatchProfileResponse,
  Profile,
} from "@/lib/api/types";

const PROFILE_KEY = ["profile", "me"] as const;

/** Sensible default profile for a freshly-created user. */
const DEFAULT_PROFILE: Profile = {
  id: "stub-user-1",
  display_name: "Mon bon seigneur",
  devise: null,
  favorite_character: null,
  voice_pref: "jacquouille",
  notifs_on: true,
  ration_hour: 20,
  has_onboarded: false,
};

/**
 * GET /api/profile — Wave 1b stub returning a default profile.
 * Wave 1c will swap to real fetch.
 */
export function useProfile() {
  return useQuery<GetProfileResponse>({
    queryKey: PROFILE_KEY,
    queryFn: async () => {
      // Wave 1b: stub. Wave 1c will swap to real fetch('/api/profile').
      await new Promise((r) => setTimeout(r, 30));
      // Read from in-memory module state if a previous PATCH ran in
      // this session (the mutation below mutates the same module-level
      // object so the stub feels alive across navigations).
      return { ...stubMutableProfile };
    },
    staleTime: 60_000,
  });
}

/**
 * PATCH /api/profile — Wave 1b stub that updates an in-memory profile.
 * Wave 1c will swap to real PATCH.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation<PatchProfileResponse, Error, PatchProfileRequest>({
    mutationFn: async (patch) => {
      // Wave 1b: stub. Wave 1c will swap to real PATCH /api/profile.
      await new Promise((r) => setTimeout(r, 50));
      // Mutate the module-level profile so subsequent useProfile reads
      // see the change. Real backend will persist for real.
      stubMutableProfile = { ...stubMutableProfile, ...patch };
      return { ...stubMutableProfile };
    },
    onSuccess: (updated) => {
      // Optimistically seed the cache with the new profile so any
      // component already mounted (settings, onboarding) sees it.
      queryClient.setQueryData(PROFILE_KEY, updated);
    },
  });
}

// ── Module-private stub state (Wave 1b only) ─────────────────────────
//
// Mutable so the PATCH stub can persist a value across hook calls in
// the same session. Reset on every page reload — fine for a stub. Wave
// 1c removes this entire block in favor of real server state.
let stubMutableProfile: Profile = { ...DEFAULT_PROFILE };
