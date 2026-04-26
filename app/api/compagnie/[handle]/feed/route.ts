import { NextResponse } from "next/server";

import type {
  FeedEvent,
  FeedEventKind,
  GetCompagnieFeedResponse,
} from "@/lib/api/types";
import { requireUser } from "@/lib/server/auth";
import { classifyHandle } from "@/lib/server/compagnie";

export const dynamic = "force-dynamic";

// =====================================================================
// GET /api/compagnie/[id]/feed?cursor=<created_at>&limit=<n>
//
// Paginated banter feed. Returns the most-recent FEED_PAGE_DEFAULT
// events for the compagnie (or fewer if specified by `limit`), keyset-
// paginated by `created_at` descending.
//
// CURSOR
//   The cursor is the ISO timestamp (`created_at`) of the LAST event
//   returned in the previous page. The next page returns events with
//   `created_at < cursor`. `null` cursor → start of feed (newest first).
//   `next_cursor` is null when fewer than `limit` events were returned
//   (we've reached the end).
//
// JOIN ON profiles.display_name
//   The contract requires `actor_display_name` on each event. We fetch
//   the unique actor IDs from the page and resolve them in one extra
//   query against `profiles`. We could use a Postgres-relational select
//   but feed_events.actor_id has no FK to profiles (it's to auth.users)
//   so the relational hint wouldn't resolve. Two queries it is.
//
// AUTH
//   feed_events SELECT policy is members-only (see migration 0004),
//   so we don't need an explicit membership check here — RLS handles
//   it. A non-member querying just gets an empty events[] back.
//   Note: we still 400 on bad UUID shape so the caller knows.
// =====================================================================

const FEED_PAGE_DEFAULT = 20;
const FEED_PAGE_MAX = 50;

/** Validates a kind string against the FeedEventKind union. */
function isFeedEventKind(value: unknown): value is FeedEventKind {
  return (
    value === "mastery" ||
    value === "fail" ||
    value === "rank" ||
    value === "duel" ||
    value === "ration"
  );
}

export async function GET(
  request: Request,
  context: { params: { handle: string } }
) {
  let user, supabase;
  try {
    ({ user, supabase } = await requireUser());
  } catch (resp) {
    return resp as Response;
  }

  const classified = classifyHandle(context.params.handle);
  if (!classified || classified.kind !== "id") {
    return NextResponse.json(
      {
        error: "validation",
        message: "Identifiant de compagnie invalide.",
      },
      { status: 400 }
    );
  }

  const compagnieId = classified.id;

  // Parse query params.
  const url = new URL(request.url);
  const cursorRaw = url.searchParams.get("cursor");
  const limitRaw = url.searchParams.get("limit");

  // Limit clamp: default 20, max 50 to bound DB cost.
  let limit = FEED_PAGE_DEFAULT;
  if (limitRaw) {
    const parsed = parseInt(limitRaw, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      limit = Math.min(parsed, FEED_PAGE_MAX);
    }
  }

  // Cursor must be parseable as a date if provided. Failing to parse
  // a 400 rather than silently fall back to "no cursor" — that would
  // hide bugs in the FE pagination wiring.
  let cursorISO: string | null = null;
  if (cursorRaw) {
    const t = Date.parse(cursorRaw);
    if (!Number.isFinite(t)) {
      return NextResponse.json(
        { error: "validation", message: "Curseur invalide." },
        { status: 400 }
      );
    }
    cursorISO = new Date(t).toISOString();
  }

  // Build the events query.
  let query = supabase
    .from("feed_events")
    .select("id, compagnie_id, actor_id, kind, payload, created_at")
    .eq("compagnie_id", compagnieId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);

  if (cursorISO) {
    query = query.lt("created_at", cursorISO);
  }

  const { data: rows, error: feedErr } = await query;
  if (feedErr) {
    // We don't know whether this user IS a member; under RLS a
    // non-member just gets an empty array (not an error). An actual
    // error here is infrastructure smoke.
    console.error("[/api/compagnie/[id]/feed] read failed", {
      compagnieId,
      userId: user.id,
      error: feedErr,
    });
    return NextResponse.json(
      { error: "internal", message: "Lecture du fil impossible." },
      { status: 500 }
    );
  }

  const events = rows ?? [];
  if (events.length === 0) {
    const empty: GetCompagnieFeedResponse = {
      events: [],
      next_cursor: null,
    };
    return NextResponse.json(empty);
  }

  // Resolve display_names for actors in this page. dedupe to keep the
  // IN clause tight.
  const actorIds = Array.from(new Set(events.map((e) => e.actor_id)));
  const { data: profileRows, error: profErr } = await supabase
    .from("profiles")
    .select("id, display_name")
    .in("id", actorIds);
  if (profErr) {
    console.error("[/api/compagnie/[id]/feed] profile join failed", {
      compagnieId,
      error: profErr,
    });
    // Non-fatal: render with "Visiteur" fallbacks so the feed still
    // returns something useful.
  }
  const nameById = new Map<string, string>();
  for (const p of profileRows ?? []) {
    nameById.set(p.id, p.display_name);
  }

  const mappedEvents: FeedEvent[] = events.map((row) => {
    const kind: FeedEventKind = isFeedEventKind(row.kind)
      ? row.kind
      : "ration"; // defensive — DB CHECK should prevent unknowns
    const payload = (row.payload ?? {}) as Record<string, unknown>;
    return {
      id: row.id,
      kind,
      actor_id: row.actor_id,
      actor_display_name: nameById.get(row.actor_id) ?? "Visiteur",
      payload,
      created_at: row.created_at,
    };
  });

  // Compute next cursor. If we got fewer than `limit` events, we've
  // reached the end — null cursor. Otherwise it's the oldest event's
  // created_at (we ordered DESC, so events[length-1] is the oldest).
  const nextCursor =
    mappedEvents.length < limit
      ? null
      : mappedEvents[mappedEvents.length - 1].created_at;

  const response: GetCompagnieFeedResponse = {
    events: mappedEvents,
    next_cursor: nextCursor,
  };
  return NextResponse.json(response);
}
