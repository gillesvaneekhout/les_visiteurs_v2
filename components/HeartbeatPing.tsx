/**
 * HeartbeatPing — invisible mounter for the presence heartbeat.
 *
 * Wave 7g. Mounted once at the top of the tree (inside Providers), it
 * watches useProfile to know if the user is authed; when they are, it
 * fires the useHeartbeat loop (POST /api/heartbeat every 60s, paused
 * while the tab is hidden).
 *
 * Why a dedicated component vs. calling useHeartbeat from each home
 *   - Single mount = one global timer, no duplicates if the user
 *     crosses pages.
 *   - Enabling/disabling on auth state means /login, /onboarding etc.
 *     don't fire pointless heartbeats.
 */

"use client";

import { useProfile } from "@/lib/hooks/useProfile";
import { useHeartbeat } from "@/lib/hooks/useHeartbeat";

export function HeartbeatPing() {
  const { data: profile } = useProfile();
  // Only fire when we have a confirmed authed profile. useProfile uses
  // apiFetch which redirects unauthenticated callers to /login — but
  // until that redirect lands, profile is undefined, which keeps us
  // disabled. Once it resolves to a Profile, we light up.
  useHeartbeat(Boolean(profile));
  return null;
}
