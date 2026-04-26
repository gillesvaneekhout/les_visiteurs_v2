/**
 * useSessionSubmit — POSTs the completed session to the backend.
 *
 * Wave 1c-2a: now wired to the real `POST /api/session`. The mutation
 * shape (`mutate(payload)` returns `PostSessionResponse`) is unchanged
 * from the Wave 1b stub, so the Outro consumer didn't need to know.
 *
 * Side-effects:
 *   - 401 → redirect to /login (caller sees an UnauthenticatedError;
 *     the Outro's mutation flips to `error` and we lose the session;
 *     acceptable — the user must re-auth anyway)
 *   - 5xx → toasted by `apiFetch` itself; the Outro stays on its
 *     "submitting..." state then flips to error
 *
 * On success, we invalidate the today-ration cache so the home screen
 * picks up `already_completed = true` next visit.
 */

"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  PostSessionRequest,
  PostSessionResponse,
} from "@/lib/api/types";

export function useSessionSubmit() {
  const queryClient = useQueryClient();

  return useMutation<PostSessionResponse, Error, PostSessionRequest>({
    mutationFn: (req) =>
      apiFetch<PostSessionResponse>("/api/session", {
        method: "POST",
        body: JSON.stringify(req),
      }),
    // After a successful submit, invalidate the ration query so the
    // home screen re-fetches and shows already_completed=true. The
    // server is the source of truth for that flag now.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ration", "today"] });
    },
  });
}
