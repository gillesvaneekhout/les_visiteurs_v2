/**
 * useLeaderboard — GET /api/compagnie/[id]/leaderboard?sort=...
 *
 * Wave 2b. Powers the /compagnie page (XP / Streak / Maîtrisées tabs).
 *
 * The sort param drives both the cache key and the query string: switching
 * tabs is just calling the hook with a different `sort`. TanStack caches
 * each tab independently so back-and-forth is instant after the first hit.
 *
 * Lanterne rouge:
 *   The server flags exactly one entry per response with
 *   `is_lanterne_rouge: true`. The client doesn't compute it — keeps the
 *   "last place" rule (lowest by sort, with tiebreakers) in one place.
 */

"use client";

import { useQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type {
  GetCompagnieLeaderboardResponse,
  LeaderboardSort,
} from "@/lib/api/types";

/** Cache key. Scoped by compagnie id + sort so tabs cache independently. */
function leaderboardKey(compagnieId: string, sort: LeaderboardSort) {
  return ["leaderboard", compagnieId, sort] as const;
}

/**
 * Read the leaderboard for a compagnie + sort.
 *
 * @param compagnieId — The compagnie's UUID, from useCompagnie().
 * @param sort        — One of "xp" | "streak" | "mastered".
 *
 * If `compagnieId` is empty/undefined the query is disabled. Useful when
 * the page mounts before useCompagnie() has resolved.
 */
export function useLeaderboard(
  compagnieId: string | null | undefined,
  sort: LeaderboardSort
) {
  return useQuery<GetCompagnieLeaderboardResponse>({
    queryKey: leaderboardKey(compagnieId ?? "_", sort),
    queryFn: () =>
      apiFetch<GetCompagnieLeaderboardResponse>(
        `/api/compagnie/${compagnieId}/leaderboard?sort=${sort}`
      ),
    // Only fire when we have a compagnie id.
    enabled: Boolean(compagnieId),
    // Stats refresh slowly — 30s is plenty before we re-poll.
    staleTime: 30_000,
  });
}
