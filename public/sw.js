/**
 * Le Grimoire — Push service worker (Wave 4a).
 *
 * Lives at /sw.js (root scope) so it can intercept push events for the
 * whole origin. We deliberately keep this file small and dependency-free:
 *   - the browser fetches it as-is (no bundler);
 *   - it must work on iOS Safari 16.4+ (PWA install) AND Android Chrome.
 *
 * Three lifecycle handlers:
 *
 *   install
 *     Calls skipWaiting() so the new worker activates immediately on
 *     deploy. We don't need a CACHE here — push only.
 *
 *   activate
 *     Claims the open clients so subsequent pages talk to this worker
 *     without a reload.
 *
 *   push
 *     The push service hands us an event with .data — we decode the
 *     JSON payload (title/body/url) and call showNotification.
 *     Falls back to a generic message if the payload is empty or
 *     malformed.
 *
 *   notificationclick
 *     Opens (or focuses) a tab at the URL the payload supplied. Default
 *     is the origin root.
 *
 *   pushsubscriptionchange
 *     Some browsers rotate the subscription endpoint silently. When
 *     that happens this event fires and we re-subscribe with the same
 *     VAPID public key, then POST the new subscription up to the
 *     server. Without this, push silently stops working on those users.
 */

/* eslint-disable no-undef */ // self / registration are SW globals.

self.addEventListener("install", () => {
  // Skip the standard "wait for old worker to die" step so a deploy
  // takes effect on the next page load instead of two loads later.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  // Default copy mirrors the README's notification spec for the
  // ration-time push. Used when the payload is absent or malformed,
  // which shouldn't happen but is the safest fallback.
  const fallback = {
    title: "Le Grimoire de Montmirail",
    body: "Ohé, mon bon seigneur ! Ta ration t'attend.",
    url: "/",
  };

  let payload = fallback;
  if (event.data) {
    try {
      payload = { ...fallback, ...event.data.json() };
    } catch (_e) {
      // Some push services / browsers deliver text payloads. Treat the
      // raw text as the body so the user still gets *something*.
      try {
        payload = { ...fallback, body: event.data.text() };
      } catch (_) {
        // Ignore; payload stays fallback.
      }
    }
  }

  const options = {
    body: payload.body,
    // /icon is the Next.js-generated 192×192 PWA icon (app/icon.tsx).
    icon: "/icon",
    badge: "/icon",
    // Pass the URL through so notificationclick knows where to navigate.
    data: { url: payload.url || "/" },
    // Vibration pattern is a small medieval-feeling pulse. Falls back
    // silently on platforms that don't support it (iOS).
    vibrate: [80, 40, 80],
  };

  event.waitUntil(self.registration.showNotification(payload.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clientList) => {
        // If a tab on our origin is already open, focus + navigate it
        // rather than spawning a fresh one.
        for (const client of clientList) {
          if ("focus" in client) {
            client.focus();
            if ("navigate" in client) {
              try {
                client.navigate(targetUrl);
              } catch (_) {
                // Cross-origin navigate throws — ignore.
              }
            }
            return;
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(targetUrl);
        }
      })
  );
});

self.addEventListener("pushsubscriptionchange", (event) => {
  // Re-subscribe with the same VAPID public key, then POST the new
  // subscription to /api/push/subscribe. The server upserts on
  // (user_id, endpoint) so a duplicate-from-rotation is a no-op.
  event.waitUntil(
    (async () => {
      try {
        const oldEndpoint = event.oldSubscription && event.oldSubscription.endpoint;
        const applicationServerKey = event.newSubscription
          ? event.newSubscription.options.applicationServerKey
          : event.oldSubscription
            ? event.oldSubscription.options.applicationServerKey
            : null;

        if (!applicationServerKey) return;

        const fresh = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        });

        // Tell the server the new endpoint exists. We don't include
        // credentials here because /api/push/subscribe rides on the
        // user's auth cookie which the SW context doesn't carry — but
        // fetch from a SW DOES carry cookies by default unless we
        // override credentials, so this Just Works on most browsers.
        await fetch("/api/push/subscribe", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            endpoint: fresh.endpoint,
            keys: {
              p256dh: arrayBufferToBase64Url(fresh.getKey("p256dh")),
              auth: arrayBufferToBase64Url(fresh.getKey("auth")),
            },
          }),
        });

        // Best-effort: also tell the server to drop the stale endpoint.
        if (oldEndpoint && oldEndpoint !== fresh.endpoint) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ endpoint: oldEndpoint }),
          });
        }
      } catch (_e) {
        // Swallow — we can't surface anything to the user from a SW
        // background event. Next page-load will trigger a fresh
        // subscribe via lib/push/register.ts.
      }
    })()
  );
});

/**
 * Convert an ArrayBuffer (returned by PushSubscription.getKey()) to a
 * base64url string, matching the wire format that /api/push/subscribe
 * expects (web-push uses URL-safe base64 internally). Native
 * btoa(String.fromCharCode(...)) only handles binary strings, so we
 * walk the bytes manually.
 */
function arrayBufferToBase64Url(buffer) {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  // btoa → standard base64 → URL-safe (replace + and /, strip =).
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
