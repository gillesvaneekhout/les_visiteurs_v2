/**
 * useCompagniePreview / useJoinCompagnie — for the /compagnie/join flow.
 *
 * Wave 2b. The join screen has two phases:
 *
 *   1. The user types a 5-letter code; we live-preview the matching
 *      compagnie (name + sigil + member_count). useCompagniePreview()
 *      returns null while the code is incomplete and triggers a fetch
 *      once 5 chars are entered. A 404 is "no compagnie under this seal,
 *      ribaud" — we surface that as a clean error state in the UI, not
 *      a toast.
 *
 *   2. The user confirms; useJoinCompagnie() POSTs to
 *      /api/compagnie/[code]/join and on success invalidates the
 *      home-page compagnie cache so SoloHome flips to CompagnieHome.
 *
 * The hooks intentionally don't care about render-while-typing
 * debouncing — TanStack's `enabled` flag + `staleTime` are enough. If
 * the user types beyond 5 chars (paste with whitespace), the join
 * screen normalises before passing in.
 */

"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  GetCompagniePreviewResponse,
  PostCompagnieJoinResponse,
} from "@/lib/api/types";
import { COMPAGNIE_KEY } from "./useCompagnie";

/**
 * Cache key for a compagnie preview by invite code. Code is uppercase;
 * we trust the caller to normalise.
 */
function previewKey(code: string) {
  return ["compagnie", "preview", code] as const;
}

/**
 * GET /api/compagnie/[code] — preview a compagnie by invite code.
 *
 * Returns:
 *   - undefined while loading or while `code` is not 5 letters
 *   - the preview payload if found
 *   - error.status === 404 → caller renders "no compagnie found"
 *
 * `enabled` gates the fetch so we don't hammer the server while the
 * user is mid-typing. The user has to hit 5 chars before we lookup.
 */
export function useCompagniePreview(code: string) {
  // Normalise: 5 uppercase A-Z letters. Any other input → no fetch.
  const normalised = code.toUpperCase().slice(0, 5);
  const isComplete = /^[A-Z]{5}$/.test(normalised);

  return useQuery<GetCompagniePreviewResponse>({
    queryKey: previewKey(normalised),
    queryFn: () =>
      apiFetch<GetCompagniePreviewResponse>(
        `/api/compagnie/${normalised}`
      ),
    enabled: isComplete,
    // Previews are cheap and stable — keep them around for 60s in case
    // the user navigates away and back.
    staleTime: 60_000,
    // 404 is part of the UX flow ("no compagnie under this seal") — no
    // need to retry. Other errors bubble through apiFetch's defaults.
    retry: (failureCount, error) => {
      if (
        error &&
        typeof error === "object" &&
        "status" in error &&
        (error as { status: number }).status === 404
      ) {
        return false;
      }
      return failureCount < 1;
    },
  });
}

/**
 * POST /api/compagnie/[code]/join — confirm joining the compagnie.
 *
 * On success, seeds the home-page compagnie cache so /home flips
 * straight to CompagnieHome without an extra round-trip.
 */
export function useJoinCompagnie() {
  const queryClient = useQueryClient();

  return useMutation<PostCompagnieJoinResponse, Error, string>({
    mutationFn: (code) => {
      const normalised = code.toUpperCase().slice(0, 5);
      return apiFetch<PostCompagnieJoinResponse>(
        `/api/compagnie/${normalised}/join`,
        { method: "POST" }
      );
    },
    onSuccess: () => {
      // The members list isn't in the join response (just the compagnie
      // itself). Invalidate so the home page re-fetches the full
      // GetCompagnieResponse (compagnie + members) on next mount.
      queryClient.invalidateQueries({ queryKey: COMPAGNIE_KEY });
    },
  });
}
