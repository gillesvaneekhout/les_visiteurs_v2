/**
 * useRationToday — fetches today's daily ration for the current user.
 *
 * Wave 1c-2a: now wired to the real `GET /api/ration/today`. Returns the
 * `GetRationTodayResponse` from `lib/api/types.ts`. The TanStack Query
 * wrapper keeps the same shape Wave 1b consumers wired against — only
 * the queryFn body changed when the stub was removed.
 *
 * Auth / error semantics live in `lib/api/client.ts`:
 *   - 401 → redirects to /login (caller sees an UnauthenticatedError)
 *   - 5xx → toasts an error to the user (caller's `error` is populated)
 */

"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type { GetRationTodayResponse } from "@/lib/api/types";

/**
 * Cache key for today's ration. Plain "today" — the server resolves the
 * actual date in Europe/Paris. We don't include user ID because the
 * cookie-bound fetch handles that, and TanStack's per-page QueryClient
 * is already scoped to one signed-in session at a time.
 */
const RATION_KEY = ["ration", "today"] as const;

export function useRationToday() {
  return useQuery<GetRationTodayResponse>({
    queryKey: RATION_KEY,
    queryFn: () => apiFetch<GetRationTodayResponse>("/api/ration/today"),
    // Daily ration is stable per day — don't refetch unnecessarily.
    // 5 minutes matches the staleness on Wave 1b's stub so the rest of
    // the app's expectations don't shift.
    staleTime: 5 * 60 * 1000,
  });
}
