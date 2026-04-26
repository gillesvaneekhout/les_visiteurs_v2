# Realtime: subscribing to the banter feed

Wave 2a wires `public.feed_events` into Supabase's `supabase_realtime`
publication (see migration 0007). The frontend can now stream live INSERTs
on the table without polling.

## How RLS interacts with Realtime

Supabase Realtime applies the same Row-Level Security policies as REST.
Our `feed_events` SELECT policy is members-only:

```sql
CREATE POLICY feed_events_select_member ON public.feed_events
  FOR SELECT
  USING (public.is_compagnie_member(compagnie_id, auth.uid()));
```

Therefore a subscription as the user's anon-key cookie-bound client only
receives events for compagnies the user belongs to. Non-members see nothing
even if the channel filter is missing/broad. **You do not need a service-
role client to subscribe** — and you should never use one in the browser.

## Subscription pattern (frontend)

```ts
"use client";

import { useEffect } from "react";

import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { FeedEvent } from "@/lib/api/types";

/**
 * Subscribe to live feed inserts for one compagnie. Returns an unsub
 * callback the caller MUST invoke on unmount or on compagnie switch.
 *
 *   useEffect(() => {
 *     const off = subscribeToFeed(compagnieId, (evt) => {
 *       queryClient.setQueryData(["feed", compagnieId], (old) => ({
 *         ...old,
 *         events: [evt, ...(old?.events ?? [])],
 *       }));
 *     });
 *     return off;
 *   }, [compagnieId]);
 */
export function subscribeToFeed(
  compagnieId: string,
  onInsert: (event: FeedEvent) => void,
): () => void {
  const supabase = createSupabaseBrowserClient();

  // Use a per-compagnie channel name. The FILTER below scopes the
  // server-side fan-out — RLS still applies on top.
  const channel = supabase
    .channel(`feed:${compagnieId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "feed_events",
        filter: `compagnie_id=eq.${compagnieId}`,
      },
      (payload) => {
        // payload.new is the INSERTed row. We map it into the API
        // contract's FeedEvent shape minimally — note that
        // actor_display_name is NOT carried by the realtime payload
        // (Realtime streams the raw row, not joined data). Either:
        //   1. The FE keeps a Map<actor_id, display_name> built from
        //      the GET /api/compagnie route's members[] and resolves
        //      the name at render time.
        //   2. Or it triggers a re-fetch of the feed page on insert
        //      (rate-limited).
        const row = payload.new as {
          id: number;
          actor_id: string;
          kind: FeedEvent["kind"];
          payload: Record<string, unknown>;
          created_at: string;
        };
        onInsert({
          id: row.id,
          kind: row.kind,
          actor_id: row.actor_id,
          actor_display_name: "", // FE fills in via members[] map
          payload: row.payload,
          created_at: row.created_at,
        });
      },
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
```

## Things to know

1. **No display_name in the payload.** Realtime streams the raw row only.
   Resolve `actor_display_name` client-side from the compagnie's members
   list (or re-query `/api/compagnie/[id]/feed?cursor=…&limit=1` on insert
   if you want the server-canonicalised shape).

2. **Heartbeats and reconnects.** `@supabase/ssr`'s browser client handles
   websocket reconnect automatically. If the user backgrounds the tab and
   the websocket drops, expect a small gap; the next session POST will
   re-emit feed events for the calling user as usual.

3. **One channel per compagnie.** The user is in at most one compagnie at
   a time (Wave 2a invariant), so the subscription set is one channel.
   When the user leaves and joins a new compagnie, tear down and create.

4. **Realtime publication is set in migration 0007.** Verify it via:
   ```bash
   npm run db:verify  # check #6 lists pg_cron — separately, query
                      # pg_publication_tables to confirm feed_events.
   ```
