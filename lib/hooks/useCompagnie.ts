/**
 * useCompagnie / useCreateCompagnie / useLeaveCompagnie — read + lifecycle
 * mutations for the user's current compagnie.
 *
 * Wave 2b. Mirrors the Wave 1c-2a pattern (`apiFetch` + TanStack Query)
 * established in useProfile.ts and useRationToday.ts.
 *
 * Cache key:
 *   ["compagnie", "me"]  — the user's current compagnie (or null).
 *   The leaderboard + feed live under their own keys, scoped by id;
 *   they invalidate explicitly when this one mutates.
 *
 * Why three hooks in one file?
 *   They all share `COMPAGNIE_KEY` and need to cooperate on
 *   invalidation. Colocating avoids drift on that key.
 *
 * Auth / error semantics live in `lib/api/client.ts`:
 *   - 401 → redirects to /login (caller sees an UnauthenticatedError)
 *   - 5xx → toasts an error in French; caller's error is populated
 *   - 4xx (validation, 404 invalid code, …) → no toast; caller decides
 *
 * Backend status:
 *   The `/api/compagnie/*` route handlers are being shipped in parallel
 *   on `feature/wave-2a-compagnies-api`. Until that lands in main these
 *   hooks will return network errors against `/api/compagnie` — the
 *   E2E specs stub the routes at the network layer to keep the UI
 *   testable in isolation. Once the backend merges, no change needed
 *   here: the contract types in `lib/api/types.ts` are locked.
 */

"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  DeleteCompagnieResponse,
  GetCompagnieResponse,
  PostCompagnieRequest,
  PostCompagnieResponse,
} from "@/lib/api/types";

/**
 * Cache key for the user's current compagnie. The server resolves the
 * actual user from the cookie, so we don't include user id in the key.
 */
export const COMPAGNIE_KEY = ["compagnie", "me"] as const;

/**
 * GET /api/compagnie — the user's current compagnie + members.
 *
 * Returns `{ compagnie: null, members: [] }` when the user is solo —
 * that's the normal pre-Wave-2 state. Consumers should branch on
 * `data?.compagnie === null` not on errors.
 */
export function useCompagnie() {
  return useQuery<GetCompagnieResponse>({
    queryKey: COMPAGNIE_KEY,
    queryFn: () => apiFetch<GetCompagnieResponse>("/api/compagnie"),
    // 1 minute staleness — same as useProfile. Realtime updates from the
    // banter feed will re-fetch members when stats change.
    staleTime: 60_000,
  });
}

/**
 * POST /api/compagnie — create a new compagnie. Caller becomes leader.
 *
 * On success, seeds the cache with the freshly created compagnie so
 * the home screen flips to CompagnieHome on the next render — no
 * round-trip needed.
 */
export function useCreateCompagnie() {
  const queryClient = useQueryClient();

  return useMutation<PostCompagnieResponse, Error, PostCompagnieRequest>({
    mutationFn: (payload) =>
      apiFetch<PostCompagnieResponse>("/api/compagnie", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: (created) => {
      // Seed the cache with the new compagnie. Members starts as just
      // the creator; the next refetch will resolve the joined profile
      // basics. We set members:[] here so consumers can render the
      // hero card immediately while members hydrate.
      queryClient.setQueryData<GetCompagnieResponse>(COMPAGNIE_KEY, {
        compagnie: created.compagnie,
        members: [],
      });
      // Invalidate so the next mount re-fetches with full member data
      // (display names + stats — populated by the GET handler with a
      // join we'd rather not duplicate client-side).
      queryClient.invalidateQueries({ queryKey: COMPAGNIE_KEY });
    },
  });
}

/**
 * DELETE /api/compagnie — leave the current compagnie.
 *
 * Per contract: if the leader leaves and is the last member, the
 * server disbands the compagnie. The response is just `{ ok: true }`
 * either way; the cache flips back to `compagnie: null` here so the
 * home screen reverts to SoloHome immediately.
 */
export function useLeaveCompagnie() {
  const queryClient = useQueryClient();

  return useMutation<DeleteCompagnieResponse, Error, void>({
    mutationFn: () =>
      apiFetch<DeleteCompagnieResponse>("/api/compagnie", {
        method: "DELETE",
      }),
    onSuccess: () => {
      // Optimistic flip — the user is solo again.
      queryClient.setQueryData<GetCompagnieResponse>(COMPAGNIE_KEY, {
        compagnie: null,
        members: [],
      });
      // Drop any leaderboard / feed caches that referenced the old id.
      queryClient.invalidateQueries({ queryKey: ["leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}
