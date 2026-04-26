/**
 * BanterFeed — the live "what your compagnons just did" stream.
 *
 * Wave 2b. Powers the home-screen feed below the ration hero.
 *
 * Real-time strategy:
 *   - useFeed() drives the data via TanStack's useInfiniteQuery, with a
 *     30s polling fallback in place.
 *   - In addition, we subscribe to Supabase Realtime on the
 *     `feed_events` table (filtered to the current compagnie). When an
 *     event arrives we invalidate the feed cache so the next render
 *     fetches the fresh row(s).
 *
 *   The realtime subscription pattern we use here is conservative —
 *   we don't try to merge incoming rows into the cache directly
 *   (that's brittle: cursor pagination doesn't compose well with
 *   client-side inserts). Instead we trigger a refetch which is fast
 *   on a small page (≤20 events).
 *
 *   TODO(realtime): once the backend's `lib/server/realtime.md` lands
 *   and confirms the channel/topic conventions, double-check the
 *   `.on("postgres_changes", { event: "INSERT", table: "feed_events"
 *   ... })` filter shape matches. Right now we use the standard
 *   @supabase/realtime-js syntax against `public.feed_events` filtered
 *   by `compagnie_id=eq.<id>`, which Supabase RLS gates by membership.
 *   If the file lands and proposes a different channel name (e.g. a
 *   per-compagnie topic broadcast), swap the subscription accordingly.
 *
 * Loading / empty states:
 *   - `isLoading` → skeleton dots (same vellum-dim style as elsewhere).
 *   - empty + loaded → "Personne n'a tenu sa ration aujourd'hui." copy.
 *   - error → toasted by apiFetch already; we render a quiet retry.
 */

"use client";

import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { Sigil } from "@/components/Sigil";
import { feedKey, useFeed } from "@/lib/hooks/useFeed";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { FeedEvent, FeedEventKind } from "@/lib/api/types";

interface BanterFeedProps {
  compagnieId: string;
}

export function BanterFeed({ compagnieId }: BanterFeedProps) {
  const queryClient = useQueryClient();
  const {
    data,
    isLoading,
    isError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useFeed(compagnieId);

  // ── Realtime subscription ──
  // Subscribe once per compagnie id; teardown on unmount or id-change.
  // The handler is intentionally tiny: invalidate, let useFeed re-fetch.
  useEffect(() => {
    if (!compagnieId) return;

    let channel: ReturnType<
      ReturnType<typeof createSupabaseBrowserClient>["channel"]
    > | null = null;

    try {
      const supabase = createSupabaseBrowserClient();
      channel = supabase
        .channel(`feed:${compagnieId}`)
        .on(
          // The `postgres_changes` ext relays INSERT/UPDATE/DELETE on
          // a target table. Filter by compagnie_id so each user only
          // gets events for their compagnie (RLS double-checks anyway).
          "postgres_changes" as never,
          {
            event: "INSERT",
            schema: "public",
            table: "feed_events",
            filter: `compagnie_id=eq.${compagnieId}`,
          },
          () => {
            // Invalidate, don't try to merge — cursor pagination +
            // optimistic insert is finicky. Refetch is fast on ≤20.
            queryClient.invalidateQueries({
              queryKey: feedKey(compagnieId),
            });
          }
        )
        .subscribe();
    } catch (err) {
      // Supabase env vars missing? Realtime is best-effort here; the
      // 30s poll in useFeed picks up the slack. Console-warn so the
      // dev sees it — this should never fire in prod.
      console.warn("[BanterFeed] realtime subscribe skipped:", err);
    }

    return () => {
      if (channel) {
        try {
          channel.unsubscribe();
        } catch {
          // ignore
        }
      }
    };
  }, [compagnieId, queryClient]);

  // Flatten pages → single events list. Most recent first (server's order).
  const events = data?.pages.flatMap((p) => p.events) ?? [];

  if (isLoading) {
    return (
      <div className="py-4 text-center text-[11px] italic text-gr-vellum-dim">
        On écoute le héraut…
      </div>
    );
  }

  if (isError) {
    return (
      <div className="py-4 text-center text-[11px] italic text-gr-blood-bright">
        Le héraut s&apos;est tu. Reviens dans un instant.
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="py-4 text-center text-[11px] italic text-gr-vellum-dim">
        Personne n&apos;a tenu sa ration aujourd&apos;hui. Sois le
        premier, mortecouille.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      {events.map((ev) => (
        <BanterRow key={ev.id} event={ev} />
      ))}

      {/* Load-more button — only shown if cursor pagination has more pages */}
      {hasNextPage && (
        <button
          type="button"
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-2 self-center rounded-sharp border border-gr-gold/30 bg-transparent px-3 py-1.5 font-display text-[10px] font-bold uppercase tracking-rune text-gr-vellum-3 transition-colors hover:text-gr-gold-bright"
        >
          {isFetchingNextPage ? "On déroule…" : "◇ Voir plus"}
        </button>
      )}
    </div>
  );
}

/**
 * Single banter row — actor, what they did, when.
 *
 * `payload` is free-form JSON from the server, varying by `kind`. We
 * read it loosely with optional chaining so a missing field shows a
 * sensible fallback instead of crashing.
 */
function BanterRow({ event }: { event: FeedEvent }) {
  const verb = verbForKind(event.kind);
  const what = whatFromPayload(event.kind, event.payload);
  const accent = accentForKind(event.kind);

  // Use the actor's display name; we don't have favorite_character on
  // FeedEvent, so we fall back to a generic Sigil.
  return (
    <div
      className="flex items-center gap-2.5 rounded-sharp border px-2.5 py-2"
      style={{
        background: "rgba(232,215,166,0.04)",
        borderColor: "rgba(233,185,73,0.12)",
      }}
    >
      <Sigil name="Godefroy" size={28} ring={false} />
      <div className="flex-1 leading-tight">
        <div className="text-[12.5px] text-gr-vellum">
          <b className="font-semibold text-gr-gold-bright">
            {event.actor_display_name}
          </b>{" "}
          <span className="text-gr-vellum-3">{verb}</span>{" "}
          {what && (
            <i className="not-italic text-gr-gold-bright">{what}</i>
          )}
        </div>
        <div className="mt-0.5 text-[10px] text-gr-gold-deep">
          {formatRelativeTime(event.created_at)}
        </div>
      </div>
      {accent && (
        <span
          className="text-[11px]"
          style={{ color: accent.color }}
          aria-hidden
        >
          {accent.icon}
        </span>
      )}
    </div>
  );
}

// ── Kind helpers ──

function verbForKind(kind: FeedEventKind): string {
  switch (kind) {
    case "mastery":
      return "a maîtrisé";
    case "fail":
      return "a glairé sur";
    case "rank":
      return "est devenu";
    case "duel":
      return "a défié";
    case "ration":
      return "a tenu sa ration";
    default:
      return "a fait quelque chose";
  }
}

function whatFromPayload(
  kind: FeedEventKind,
  payload: Record<string, unknown>
): string | null {
  switch (kind) {
    case "mastery":
      // payload: { quote_id, text? }
      return typeof payload.text === "string"
        ? `« ${payload.text} »`
        : typeof payload.quote_id === "string"
          ? `« ${payload.quote_id} »`
          : null;
    case "fail":
      // payload: { quote_id, text?, miss_count? }
      return typeof payload.text === "string"
        ? `« ${payload.text} »`
        : typeof payload.quote_id === "string"
          ? `« ${payload.quote_id} »`
          : null;
    case "rank":
      // payload: { rank_to, rank_to_name? }
      return typeof payload.rank_to_name === "string"
        ? payload.rank_to_name
        : typeof payload.rank_to === "string"
          ? payload.rank_to
          : null;
    case "duel":
      // payload: { opponent_display_name }
      return typeof payload.opponent_display_name === "string"
        ? payload.opponent_display_name
        : null;
    case "ration":
      // payload: { correct_count, total_count }
      if (
        typeof payload.correct_count === "number" &&
        typeof payload.total_count === "number"
      ) {
        return `« ${payload.correct_count} sur ${payload.total_count} »`;
      }
      return null;
  }
}

function accentForKind(
  kind: FeedEventKind
): { icon: string; color: string } | null {
  switch (kind) {
    case "mastery":
      return { icon: "✓", color: "#9CAE3D" };
    case "fail":
      return { icon: "🩸", color: "#C8392A" };
    case "rank":
      return { icon: "♛", color: "#FFD66B" };
    case "duel":
      return { icon: "⚔", color: "#FFD66B" };
    case "ration":
      return { icon: "◆", color: "#9CAE3D" };
    default:
      return null;
  }
}

/**
 * Cheap French-ish relative time. Locale-aware Intl.RelativeTimeFormat
 * gives us "il y a 4 minutes" automatically — we just compute the
 * unit/value for the most relevant scale.
 */
function formatRelativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const seconds = Math.max(1, Math.round((now - then) / 1000));

  const rtf = new Intl.RelativeTimeFormat("fr", { numeric: "auto" });

  if (seconds < 60) return rtf.format(-seconds, "second");
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  const days = Math.round(hours / 24);
  return rtf.format(-days, "day");
}
