/**
 * Client-side helpers for Web Push subscription (Wave 4a).
 *
 * Two top-level exports:
 *
 *   registerServiceWorker()
 *     Registers /sw.js. Idempotent — the browser dedupes by scope, so
 *     calling this on every page load is fine. Returns the
 *     ServiceWorkerRegistration once it's "active".
 *
 *   subscribeToPush(args)
 *     Asks for Notification permission (if not granted), subscribes to
 *     the Push API with our VAPID public key, then POSTs the subscription
 *     to /api/push/subscribe so the server can fan-out pushes to it later.
 *
 *     Returns one of:
 *       { status: "subscribed",       endpoint }
 *       { status: "already_subscribed", endpoint }
 *       { status: "permission_denied" }
 *       { status: "unsupported" }
 *       { status: "no_vapid_key" }
 *
 *     Never throws on permission denial / unsupported — those are
 *     normal user choices that the caller should surface gently. It
 *     DOES throw on network errors so React Query can mark them as
 *     failure states.
 *
 * Usage from a "use client" component:
 *
 *   import { registerServiceWorker, subscribeToPush } from "@/lib/push/register";
 *   await registerServiceWorker();
 *   const result = await subscribeToPush();
 *   if (result.status === "subscribed") toast("Le héraut sonnera bientôt.");
 */

import { apiFetch } from "@/lib/api/client";
import type {
  PostPushSubscribeRequest,
  PostPushSubscribeResponse,
} from "@/lib/api/types";

/** Scope for our service worker — the whole origin. */
const SW_PATH = "/sw.js";
const SW_SCOPE = "/";

/** Public-side outcome of subscribeToPush. */
export type SubscribeResult =
  | { status: "subscribed"; endpoint: string }
  | { status: "already_subscribed"; endpoint: string }
  | { status: "permission_denied" }
  | { status: "unsupported" }
  | { status: "no_vapid_key" };

/**
 * Is the runtime able to do Web Push at all?
 *
 * Three things must be true:
 *   1. We're in a browser (typeof window).
 *   2. The browser exposes serviceWorker + PushManager + Notification.
 *   3. We're on a secure origin — the browser enforces this; we don't
 *      double-check (localhost counts as secure for dev purposes).
 */
export function isPushSupported(): boolean {
  if (typeof window === "undefined") return false;
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/**
 * Register the service worker at /sw.js.
 *
 * Idempotent — the browser tracks active workers by scope and skips a
 * re-registration if the file hash hasn't changed. We `await` ready
 * so callers can chain subscribe steps without a race.
 */
export async function registerServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (!isPushSupported()) return null;

  try {
    const existing = await navigator.serviceWorker.getRegistration(SW_SCOPE);
    if (existing && existing.active) return existing;

    const registration = await navigator.serviceWorker.register(SW_PATH, {
      scope: SW_SCOPE,
    });
    // Wait for the worker to reach "active" — subscribe() will fail
    // otherwise on a fresh install.
    await navigator.serviceWorker.ready;
    return registration;
  } catch (err) {
    console.warn("[push/register] service worker registration failed", err);
    return null;
  }
}

/**
 * Subscribe the current device for push notifications.
 *
 * Returns a SubscribeResult discriminated by `status`. Side-effects:
 *   - May call Notification.requestPermission() (shows the OS prompt).
 *   - On success, POSTs the subscription to /api/push/subscribe.
 *
 * Throws on API call failures (5xx/4xx); network and the auth cookie
 * are handled by apiFetch with a toast + rethrow.
 */
export async function subscribeToPush(): Promise<SubscribeResult> {
  if (!isPushSupported()) {
    return { status: "unsupported" };
  }

  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!vapidPublicKey) {
    console.warn(
      "[push/register] NEXT_PUBLIC_VAPID_PUBLIC_KEY is missing; cannot subscribe"
    );
    return { status: "no_vapid_key" };
  }

  // Permission gate — we ask up-front because on iOS Safari the OS
  // prompt is auto-dismissed if it isn't tied to a user gesture.
  // Callers should invoke us from a click handler.
  let permission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }
  if (permission !== "granted") {
    return { status: "permission_denied" };
  }

  // Make sure the SW is registered + active.
  const registration = await registerServiceWorker();
  if (!registration) {
    return { status: "unsupported" };
  }

  // If we already have a subscription, just confirm it's been POSTed
  // (idempotent on the server) and short-circuit.
  const existingSubscription = await registration.pushManager.getSubscription();
  if (existingSubscription) {
    await postSubscriptionToServer(existingSubscription);
    return {
      status: "already_subscribed",
      endpoint: existingSubscription.endpoint,
    };
  }

  // Fresh subscribe — VAPID public key must be a Uint8Array, not a
  // base64url string. urlBase64ToUint8Array converts. We cast through
  // `BufferSource` because TypeScript's lib.dom.d.ts narrowed the
  // Uint8Array generic in 5.7+ and the PushManager.subscribe signature
  // hasn't caught up; the runtime value is correct.
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: urlBase64ToUint8Array(vapidPublicKey) as BufferSource,
  });

  await postSubscriptionToServer(subscription);

  return { status: "subscribed", endpoint: subscription.endpoint };
}

/**
 * Forget the current subscription on this device. Useful when the user
 * toggles "Le héraut" off in settings.
 *
 * - unsubscribe() on the browser side
 * - DELETE /api/push/subscribe to remove the row server-side
 *
 * Returns true if anything was unsubscribed; false if there was nothing.
 */
export async function unsubscribeFromPush(): Promise<boolean> {
  if (!isPushSupported()) return false;

  const registration = await navigator.serviceWorker.getRegistration(SW_SCOPE);
  if (!registration) return false;

  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return false;

  const endpoint = subscription.endpoint;
  await subscription.unsubscribe();

  try {
    await apiFetch("/api/push/subscribe", {
      method: "DELETE",
      body: JSON.stringify({ endpoint }),
    });
  } catch (err) {
    // The browser-side unsubscribe already worked; the server-side row
    // will be cleaned up on the next 410-Gone fan-out anyway. Log and
    // move on.
    console.warn("[push/register] DELETE /api/push/subscribe failed", err);
  }
  return true;
}

// ─────────────────────────────────────────────────────────────────
// Internals
// ─────────────────────────────────────────────────────────────────

/**
 * POST the browser PushSubscription to /api/push/subscribe.
 *
 * The server upserts on (user_id, endpoint), so calling this multiple
 * times for the same subscription is safe. We pull keys via getKey()
 * and base64url-encode them — same wire format as the SW's
 * pushsubscriptionchange handler.
 */
async function postSubscriptionToServer(
  subscription: PushSubscription
): Promise<PostPushSubscribeResponse> {
  const p256dh = subscription.getKey ? subscription.getKey("p256dh") : null;
  const auth = subscription.getKey ? subscription.getKey("auth") : null;

  if (!p256dh || !auth) {
    throw new Error(
      "PushSubscription is missing p256dh / auth keys; cannot register."
    );
  }

  const body: PostPushSubscribeRequest = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: arrayBufferToBase64Url(p256dh),
      auth: arrayBufferToBase64Url(auth),
    },
    user_agent:
      typeof navigator !== "undefined" ? navigator.userAgent : undefined,
  };

  return apiFetch<PostPushSubscribeResponse>("/api/push/subscribe", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

/**
 * Decode a base64url VAPID public key into the Uint8Array shape that
 * PushManager.subscribe expects.
 *
 * Reference: https://web.dev/push-notifications-subscribing-a-user/
 */
function urlBase64ToUint8Array(base64UrlString: string): Uint8Array {
  const padding = "=".repeat((4 - (base64UrlString.length % 4)) % 4);
  const base64 = (base64UrlString + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");

  const rawData =
    typeof atob === "function"
      ? atob(base64)
      : Buffer.from(base64, "base64").toString("binary");

  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

/** Convert an ArrayBuffer (from getKey) to URL-safe base64. */
function arrayBufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(binary, "binary").toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
