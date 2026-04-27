/**
 * useHeartbeat — pings POST /api/heartbeat on a steady interval so
 * other clients can render a live-presence indicator next to the
 * user's avatar.
 *
 * Wave 7g.
 *
 * Behavior
 * --------
 * - Sends one heartbeat on mount (so the dot lights up immediately
 *   instead of waiting up to INTERVAL_MS).
 * - Sends one every INTERVAL_MS thereafter while the tab is visible.
 * - Pauses while document.hidden is true. The presence window on the
 *   server side is ~5 minutes; if you tab away for 6 minutes the dot
 *   fades out, which is the right answer.
 * - Resumes (with an immediate ping + interval reset) when the tab
 *   becomes visible again.
 * - Cleans up on unmount.
 *
 * Failure handling
 * ----------------
 * The endpoint already swallows DB errors and returns 200; we still
 * fire-and-forget here. Network errors are logged at debug level and
 * never bubble up — presence is best-effort UX, not correctness.
 */

"use client";

import { useEffect } from "react";

const INTERVAL_MS = 60_000; // 60s — server window is 5min, plenty of headroom.

export function useHeartbeat(enabled: boolean = true) {
  useEffect(() => {
    if (!enabled) return;

    let timer: ReturnType<typeof setInterval> | null = null;

    const ping = () => {
      // fetch is fire-and-forget. We don't await: if the browser is
      // mid-navigation, awaiting could surface AbortError noise.
      fetch("/api/heartbeat", { method: "POST" }).catch(() => {
        // Silent — see component-level docs.
      });
    };

    const start = () => {
      ping(); // immediate so the green dot lights up on first mount
      timer = setInterval(ping, INTERVAL_MS);
    };

    const stop = () => {
      if (timer !== null) {
        clearInterval(timer);
        timer = null;
      }
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        stop();
      } else if (timer === null) {
        start();
      }
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [enabled]);
}

/**
 * Helper for computing live-presence client-side from a server-supplied
 * `last_active_at`. Returns true if the timestamp is within
 * PRESENCE_WINDOW_MS of now.
 *
 * Centralised here so the threshold is one number to tune. 5 minutes
 * is generous enough for tab switches + brief network blips, tight
 * enough that a closed browser fades within ~5 minutes.
 */
export const PRESENCE_WINDOW_MS = 5 * 60_000;

export function isLive(lastActiveAt: string | null | undefined): boolean {
  if (!lastActiveAt) return false;
  const t = new Date(lastActiveAt).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t < PRESENCE_WINDOW_MS;
}
