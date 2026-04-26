/**
 * useSessionSubmit — POSTs the completed session to the backend.
 *
 * Wave 1b: STUB. Returns a hard-coded PostSessionResponse so the outro
 * screen can render. Wave 1c will swap to a real fetch.
 *
 * The TanStack Mutation pattern stays identical between stub and real:
 * the session page calls .mutate(payload), gets back a streak +
 * mastery delta, and shows the outro. Only the mutationFn body
 * changes when the backend is ready.
 */

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  PostSessionRequest,
  PostSessionResponse,
} from "@/lib/api/types";

/**
 * Hook: submit a finished session.
 *
 * Wave 1b: stub. Wave 1c will swap to real
 *   fetch('/api/session', { method: 'POST', body: JSON.stringify(req) }).
 */
export function useSessionSubmit() {
  const queryClient = useQueryClient();

  return useMutation<PostSessionResponse, Error, PostSessionRequest>({
    mutationFn: async (req) => {
      // Wave 1b: stub. Wave 1c will swap to real POST /api/session.
      // Pretend the network takes a beat — gives the outro a chance to
      // animate in instead of popping instantly on the user's tap.
      await new Promise((r) => setTimeout(r, 300));

      // Return a plausible response. The session is the user's first,
      // so streak_after = 1, no rank change, nothing newly mastered.
      // The session page should not depend on any of these specific
      // values — just structure.
      const stub: PostSessionResponse = {
        session_id: 1,
        streak_after: 1,
        rank_changed: false,
        newly_mastered: [],
      };

      // Echo what the user posted to the console while we're stubbed —
      // helpful for verifying the page assembled the right payload.
      if (typeof window !== "undefined") {
        console.info("[useSessionSubmit STUB] Wave 1b posted:", req, "→", stub);
      }

      return stub;
    },
    // After a successful submit, invalidate the ration query so the
    // home screen re-fetches and shows already_completed=true. (When
    // we go to the real backend, the server will return that flag.)
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ration", "today"] });
    },
  });
}
