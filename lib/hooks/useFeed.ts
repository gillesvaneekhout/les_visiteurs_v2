/**
 * useFeed — paginated banter feed for a compagnie home.
 *
 * Wave 2b. GET /api/compagnie/[id]/feed?cursor=...
 *
 * Two design points worth flagging:
 *
 *   1. Pagination is cursor-based, not offset-based. The server
 *      returns `next_cursor: string | null`; we pass it as `?cursor=` on
 *      the next page. This survives inserts (newer events landing while
 *      the user scrolls don't shift the page boundaries).
 *
 *   2. Realtime fallback — the banter feed is supposed to update live
 *      via Supabase Realtime when ANYONE in the compagnie completes /
 *      fails / levels-up. The realtime subscription is wired in
 *      `components/compagnie/BanterFeed.tsx` (which calls
 *      `queryClient.invalidateQueries(["feed", id])` when an event
 *      arrives). Until the backend's `lib/server/realtime.md` doc + the
 *      server-side INSERT-into-feed_events writes land, we lean on a
 *      polling fallback: `refetchInterval: 30_000`. Once realtime is
 *      wired, set the interval lower (or to false) — see TODO in
 *      BanterFeed.
 */

"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import { apiFetch } from "@/lib/api/client";
import type { GetCompagnieFeedResponse } from "@/lib/api/types";

/** Cache key. Scoped by compagnie id; pages live inside the infinite query. */
export function feedKey(compagnieId: string) {
  return ["feed", compagnieId] as const;
}

/**
 * Read the paginated banter feed for a compagnie.
 *
 * Returns a `useInfiniteQuery` result; pages are flattened by the
 * caller via `data?.pages.flatMap(p => p.events)`.
 *
 * @param compagnieId — UUID of the compagnie. Query disabled if absent.
 */
export function useFeed(compagnieId: string | null | undefined) {
  return useInfiniteQuery<GetCompagnieFeedResponse, Error>({
    queryKey: feedKey(compagnieId ?? "_"),
    queryFn: ({ pageParam }) => {
      const cursor = typeof pageParam === "string" ? pageParam : null;
      const qs = cursor ? `?cursor=${encodeURIComponent(cursor)}` : "";
      return apiFetch<GetCompagnieFeedResponse>(
        `/api/compagnie/${compagnieId}/feed${qs}`
      );
    },
    initialPageParam: null,
    getNextPageParam: (lastPage) => lastPage.next_cursor,
    enabled: Boolean(compagnieId),
    // Polling fallback while we wait for realtime to land. 30s is a
    // reasonable trade-off: live-ish without hammering the API.
    // TODO(realtime): once `lib/server/realtime.md` lands and we
    // subscribe to feed_events INSERTs in BanterFeed, drop this to
    // `refetchInterval: false` and rely on invalidation from the
    // realtime channel.
    refetchInterval: 30_000,
    // Don't refetch on focus — too aggressive when combined with the
    // 30s interval.
    refetchOnWindowFocus: false,
    staleTime: 15_000,
  });
}
