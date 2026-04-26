/**
 * Web Push fan-out helpers (Wave 4a).
 *
 * The single public surface most callers care about:
 *
 *   sendPushToUser(supabase, userId, payload, opts?)
 *     Reads every public.push_subscriptions row for the user, sends the
 *     payload via web-push, and drops 410-Gone subscriptions. Returns
 *     a SendResult counting how many were sent / cleaned up / failed.
 *
 * Internal but exported (for testing):
 *
 *   sendPushToSubscriptions(subs, payload, opts)
 *     The pure(ish) loop body — takes already-fetched rows, calls
 *     web-push directly, and reports per-row outcomes. Doesn't touch
 *     the DB. Tests stub `sendNotification` and assert this function's
 *     outcome.
 *
 *   ensureVapidConfigured()
 *     Lazy webpush.setVapidDetails() — called once per server start.
 *
 *   isGoneError(err)
 *     Detect the 410-Gone (or 404-Not-Found) push-service responses
 *     that mean "this subscription is dead, never use it again."
 *
 * Why a separate module from the routes?
 *   The cron handler (/api/push/trigger) and the manual smoke-test
 *   (/api/push/test) both fan out the same way. Centralising here
 *   lets us unit-test the cleanup-on-410 logic without spinning up
 *   the Next.js HTTP layer.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";

import type { Database } from "@/lib/db.types";

// ─────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────

/** A single push_subscriptions row, narrowed to the columns we use. */
export type PushSubscriptionRow = {
  id: number;
  user_id: string;
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

/** Payload shape — the SW reads this in its `push` handler. */
export type PushPayload = {
  title: string;
  body: string;
  /** Optional URL the notification should open when tapped. Defaults to "/". */
  url?: string;
};

/** Per-subscription outcome from a fan-out call. */
export type PushOutcome =
  | { id: number; status: "sent" }
  | { id: number; status: "gone" }
  | { id: number; status: "error"; message: string };

/** Aggregated counts returned by sendPushToUser / sendPushToSubscriptions. */
export type SendResult = {
  sent: number;
  cleaned_up: number;
  errors: number;
  outcomes: PushOutcome[];
};

// ─────────────────────────────────────────────────────────────────
// VAPID setup
// ─────────────────────────────────────────────────────────────────

/**
 * One-shot wiring of the VAPID details into web-push. Reads:
 *   NEXT_PUBLIC_VAPID_PUBLIC_KEY
 *   VAPID_PRIVATE_KEY
 *   VAPID_SUBJECT  (mailto:... — abuse-report contact)
 *
 * Throws if any are missing — callers should treat that as a config
 * problem, not a runtime error.
 *
 * The `configured` flag is cached so we only run setVapidDetails once
 * per Node process; calling it on every send burns CPU on key parsing.
 */
let configured = false;
export function ensureVapidConfigured(): void {
  if (configured) return;

  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;

  if (!publicKey || !privateKey || !subject) {
    throw new Error(
      "VAPID env not configured. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, and VAPID_SUBJECT."
    );
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);
  configured = true;
}

/**
 * Test-only escape hatch — flip the cache so subsequent calls re-read
 * env. Used by vitest setup/teardown when faking VAPID env.
 */
export function _resetVapidConfigCacheForTests(): void {
  configured = false;
}

// ─────────────────────────────────────────────────────────────────
// Error classification
// ─────────────────────────────────────────────────────────────────

/**
 * Did the push service tell us this subscription is dead?
 *
 * 410-Gone is the canonical response. 404-Not-Found also happens on
 * some browsers when the user revoked permission. We treat both as
 * "drop the row from the DB."
 */
export function isGoneError(err: unknown): boolean {
  if (!err) return false;
  const status = (err as { statusCode?: number }).statusCode;
  return status === 410 || status === 404;
}

// ─────────────────────────────────────────────────────────────────
// Pure(ish) fan-out
// ─────────────────────────────────────────────────────────────────

/**
 * Options for the underlying web-push send. We mostly accept defaults
 * but expose TTL so the cron caller can pick "burn after a few hours"
 * vs the default 4-week retention.
 */
export type SendOptions = {
  /** Seconds the push service should retain the message. Default: 3 hours. */
  ttl?: number;
  /**
   * Optional injection point for tests. When provided, used instead of
   * webpush.sendNotification. The signature mirrors web-push's so a
   * vi.fn() can sub in trivially.
   */
  send?: (
    subscription: webpush.PushSubscription,
    payload: string,
    options: webpush.RequestOptions
  ) => Promise<unknown>;
};

/**
 * Iterate `subs`, send the payload to each, and report outcomes.
 *
 * Does NOT touch the DB — see sendPushToUser for that. Tests use this
 * directly to assert send-loop behaviour with a stub `send` injected
 * via opts.
 */
export async function sendPushToSubscriptions(
  subs: PushSubscriptionRow[],
  payload: PushPayload,
  opts: SendOptions = {}
): Promise<SendResult> {
  if (subs.length === 0) {
    return { sent: 0, cleaned_up: 0, errors: 0, outcomes: [] };
  }

  ensureVapidConfigured();

  const sendImpl =
    opts.send ??
    ((subscription, body, options) =>
      webpush.sendNotification(subscription, body, options));
  const ttl = opts.ttl ?? 3 * 60 * 60; // 3 hours default

  const serialized = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url ?? "/",
  });

  const outcomes: PushOutcome[] = [];

  for (const sub of subs) {
    const browserSub: webpush.PushSubscription = {
      endpoint: sub.endpoint,
      keys: sub.keys,
    };

    try {
      await sendImpl(browserSub, serialized, { TTL: ttl });
      outcomes.push({ id: sub.id, status: "sent" });
    } catch (err) {
      if (isGoneError(err)) {
        outcomes.push({ id: sub.id, status: "gone" });
      } else {
        const message =
          err instanceof Error
            ? err.message
            : typeof err === "string"
              ? err
              : "unknown push error";
        outcomes.push({ id: sub.id, status: "error", message });
      }
    }
  }

  const sent = outcomes.filter((o) => o.status === "sent").length;
  const cleaned_up = outcomes.filter((o) => o.status === "gone").length;
  const errors = outcomes.filter((o) => o.status === "error").length;

  return { sent, cleaned_up, errors, outcomes };
}

// ─────────────────────────────────────────────────────────────────
// DB-aware top-level
// ─────────────────────────────────────────────────────────────────

/**
 * Read every push_subscriptions row for `userId`, fan out the payload
 * via web-push, then drop any rows whose endpoint returned 410-Gone.
 *
 * Bumps last_used_at on every row that succeeded so monitoring can
 * spot stale subscriptions even before they fail.
 *
 * Caller MUST pass the service-role admin Supabase client — RLS on
 * push_subscriptions is self-only, so a cookie-bound client wouldn't
 * see other users' rows. The cron and the test endpoint both use
 * createSupabaseAdminClient(); the test endpoint additionally checks
 * that the calling user is the same as the target user.
 */
export async function sendPushToUser(
  supabase: SupabaseClient<Database>,
  userId: string,
  payload: PushPayload,
  opts: SendOptions = {}
): Promise<SendResult> {
  const { data, error } = await supabase
    .from("push_subscriptions")
    .select("id, user_id, endpoint, keys")
    .eq("user_id", userId);

  if (error) throw error;

  // Narrow the JSONB `keys` column to our typed shape. Defensive — if
  // somehow a row has malformed keys we skip it rather than crashing.
  const subs: PushSubscriptionRow[] = [];
  for (const row of data ?? []) {
    const keys = row.keys as { p256dh?: string; auth?: string } | null;
    if (!keys || !keys.p256dh || !keys.auth) {
      console.warn(
        "[lib/server/push] skipping subscription row with malformed keys",
        { id: row.id, userId }
      );
      continue;
    }
    subs.push({
      id: row.id,
      user_id: row.user_id,
      endpoint: row.endpoint,
      keys: { p256dh: keys.p256dh, auth: keys.auth },
    });
  }

  const result = await sendPushToSubscriptions(subs, payload, opts);

  // DB cleanup: drop "gone" rows, bump last_used_at on "sent" rows.
  const goneIds = result.outcomes
    .filter((o) => o.status === "gone")
    .map((o) => o.id);
  const sentIds = result.outcomes
    .filter((o) => o.status === "sent")
    .map((o) => o.id);

  if (goneIds.length > 0) {
    const { error: delErr } = await supabase
      .from("push_subscriptions")
      .delete()
      .in("id", goneIds);
    if (delErr) {
      console.warn(
        "[lib/server/push] failed to delete gone push_subscriptions rows",
        { goneIds, error: delErr }
      );
    }
  }

  if (sentIds.length > 0) {
    const { error: updErr } = await supabase
      .from("push_subscriptions")
      .update({ last_used_at: new Date().toISOString() })
      .in("id", sentIds);
    if (updErr) {
      console.warn(
        "[lib/server/push] failed to bump last_used_at on push_subscriptions",
        { sentIds, error: updErr }
      );
    }
  }

  return result;
}
