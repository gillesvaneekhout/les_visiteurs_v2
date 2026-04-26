/**
 * useProfile / useUpdateProfile — read + patch the current user's profile.
 *
 * Wave 1c-2a: now wired to the real `GET/PATCH /api/profile`. Both /onboarding
 * and /settings consume these hooks; their external API is unchanged.
 *
 * Why two hooks in one file?
 *   They share the same cache key (`profile/me` for the signed-in user).
 *   Mutating seeds the cache with the response so the read is immediately
 *   fresh — keeping both colocated avoids drift on that key.
 *
 * Error / auth semantics:
 *   - 401 → redirect to /login (apiFetch handles this)
 *   - 5xx → toast.error in apiFetch; the caller's mutateAsync rejects
 *           with an ApiCallError carrying a French message
 *   - 4xx (e.g. validation) → no toast here; OnboardingFlow / SettingsForm
 *           call mutateAsync inside try/catch and surface their own copy
 */

"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  GetProfileResponse,
  PatchProfileRequest,
  PatchProfileResponse,
} from "@/lib/api/types";

const PROFILE_KEY = ["profile", "me"] as const;

/**
 * GET /api/profile — read the signed-in user's profile.
 *
 * Server auto-creates the row on signup (handle_new_user trigger). If
 * the row is missing, the route falls back to schema defaults so this
 * hook always resolves with a usable Profile shape.
 */
export function useProfile() {
  return useQuery<GetProfileResponse>({
    queryKey: PROFILE_KEY,
    queryFn: () => apiFetch<GetProfileResponse>("/api/profile"),
    // 1 minute staleness — onboarding and settings both write through
    // the mutation below, which seeds the cache, so we very rarely
    // need to refetch within a single user session.
    staleTime: 60_000,
  });
}

/**
 * PATCH /api/profile — partial update.
 *
 * Whitelisted fields per the API contract: display_name, devise,
 * favorite_character, voice_pref, notifs_on, ration_hour, has_onboarded.
 * The server responds with the full updated profile, which we seed back
 * into the cache so any mounted consumer (OnboardingFlow, SettingsForm)
 * sees the new value immediately.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();

  return useMutation<PatchProfileResponse, Error, PatchProfileRequest>({
    mutationFn: (patch) =>
      apiFetch<PatchProfileResponse>("/api/profile", {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: (updated) => {
      // Server response IS the new profile — seed the cache so the
      // useProfile reader fires once instead of refetching.
      queryClient.setQueryData(PROFILE_KEY, updated);
    },
  });
}
