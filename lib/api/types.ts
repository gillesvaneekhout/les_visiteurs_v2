/**
 * API contract types — shared between frontend and backend.
 *
 * Locked before Wave 1b dispatch so frontend and backend agents can work
 * in parallel without drift. If a route needs a new field, add it here
 * FIRST in a follow-up commit, then both sides reconcile.
 *
 * Naming convention: `<Verb><Resource>Request` for inputs, `<Verb><Resource>Response`
 * for outputs. Plain `<Resource>` types are reusable rows (often mirrors of a DB table).
 */

import type { CharacterKey } from "@/lib/seed/quotes";

// ─────────────────────────────────────────────────────────────────
// Shared resource types
// ─────────────────────────────────────────────────────────────────

/** Mirror of public.profiles, with a few computed extras the API may add. */
export type Profile = {
  id: string;
  display_name: string;
  devise: string | null;
  favorite_character: CharacterKey | null;
  /** What voice plays during the session. */
  voice_pref: "jacquouille" | "godefroy" | "mute";
  notifs_on: boolean;
  /** 0-23 hour, local time, when the daily push fires. */
  ration_hour: number;
  has_onboarded: boolean;
  /**
   * Public URL of the user's uploaded avatar (Wave 7f). When NULL the
   * Sigil falls back to the favorite_character portrait. Stored in the
   * `avatars` Supabase Storage bucket — see migration 0014.
   */
  avatar_url: string | null;
};

export type RankKey = "pelerin" | "ecuyer" | "chevalier" | "seigneur";

// ─────────────────────────────────────────────────────────────────
// GET /api/profile
// ─────────────────────────────────────────────────────────────────
export type GetProfileResponse = Profile;

// ─────────────────────────────────────────────────────────────────
// PATCH /api/profile
// ─────────────────────────────────────────────────────────────────
export type PatchProfileRequest = Partial<
  Pick<
    Profile,
    | "display_name"
    | "devise"
    | "favorite_character"
    | "voice_pref"
    | "notifs_on"
    | "ration_hour"
    | "has_onboarded"
    | "avatar_url"
  >
>;
export type PatchProfileResponse = Profile;

// ─────────────────────────────────────────────────────────────────
// GET /api/ration/today
// ─────────────────────────────────────────────────────────────────
/**
 * Today's daily ration for the authenticated user. If the user is in a
 * compagnie, it's the compagnie's ration. If solo, it's a personal ration.
 *
 * `quote_ids` references the static corpus in lib/seed/quotes.ts.
 */
export type GetRationTodayResponse = {
  ration_id: number;
  /** YYYY-MM-DD */
  date: string;
  /** e.g. "Les jurons du chevalier" — null if untheme */
  theme: string | null;
  quote_ids: string[];
  /** True if this user has already submitted a session for this ration today. */
  already_completed: boolean;
};

// ─────────────────────────────────────────────────────────────────
// POST /api/session
// ─────────────────────────────────────────────────────────────────
/** Per-quote outcome — true if the user got the quote correct overall. */
export type SessionPerQuote = {
  quote_id: string;
  correct: boolean;
};

export type PostSessionRequest = {
  ration_id: number;
  correct_count: number;
  total_count: number;
  /** Hearts remaining (0-3). hearts_left > 0 → session counts toward streak. */
  hearts_left: number;
  duration_ms: number;
  per_quote: SessionPerQuote[];
};

export type PostSessionResponse = {
  session_id: number;
  /** User's streak count after this session. */
  streak_after: number;
  /** True if the user just crossed a rank threshold. */
  rank_changed: boolean;
  /** Present if rank_changed. */
  new_rank?: {
    key: RankKey;
    name: string;
  };
  /** Quote IDs that flipped from 'seen' to 'mastered' on this session. */
  newly_mastered: string[];
};

// ─────────────────────────────────────────────────────────────────
// Phase 2 — Compagnies (group of ≤5 friends)
// ─────────────────────────────────────────────────────────────────

/** Mirror of public.compagnies. */
export type Compagnie = {
  id: string;
  name: string;
  /** Single emoji/glyph for the compagnie crest. e.g. "⚜" "☥" "⚔" */
  sigil: string;
  /** 0-23 hour, when the daily push fires for this compagnie. */
  ration_hour: number;
  /** 5-letter UPPERCASE code (e.g. 'TWIST'). Unique. */
  invite_code: string;
  /** ISO timestamp. */
  created_at: string;
  /** auth.users.id of the leader. */
  created_by: string | null;
};

/** A member of a compagnie. Joined with profile basics for UI rendering. */
export type CompagnieMember = {
  user_id: string;
  display_name: string;
  favorite_character: CharacterKey | null;
  /** Wave 7f: user-uploaded avatar URL. NULL → falls back to character portrait. */
  avatar_url: string | null;
  /**
   * Wave 7g: ISO timestamp of the user's last heartbeat. Client-side,
   * `now - last_active_at < 5 min` → live (green dot). NULL = never seen.
   */
  last_active_at: string | null;
  role: "leader" | "member";
  /** ISO timestamp. */
  joined_at: string;
  /** Aggregated stats — populated by the leaderboard / preview routes. */
  stats?: {
    streak: number;
    mastered_count: number;
    rank_key: RankKey;
  };
};

/** GET /api/compagnie — the user's current compagnie, or null. */
export type GetCompagnieResponse = {
  compagnie: Compagnie | null;
  members: CompagnieMember[];
};

/** POST /api/compagnie — create a new compagnie. Creator becomes leader. */
export type PostCompagnieRequest = {
  name: string;
  sigil: string;
  ration_hour: number;
};
export type PostCompagnieResponse = {
  compagnie: Compagnie;
};

/** GET /api/compagnie/[code] — preview a compagnie by invite code. */
export type GetCompagniePreviewResponse = {
  compagnie: Pick<Compagnie, "id" | "name" | "sigil" | "ration_hour">;
  member_count: number;
  /** True if the user is already a member. */
  is_member: boolean;
};

/** POST /api/compagnie/[code]/join */
export type PostCompagnieJoinResponse = {
  compagnie: Compagnie;
};

/** DELETE /api/compagnie — leave the compagnie (or disband if leader+last). */
export type DeleteCompagnieResponse = {
  ok: true;
};

// ─────────────────────────────────────────────────────────────────
// GET /api/compagnie/[id]/leaderboard
// ─────────────────────────────────────────────────────────────────

export type LeaderboardSort = "xp" | "streak" | "mastered";

/** One row of the leaderboard. */
export type LeaderboardEntry = {
  user_id: string;
  display_name: string;
  favorite_character: CharacterKey | null;
  /** Wave 7f: user-uploaded avatar URL (NULL → character portrait fallback). */
  avatar_url: string | null;
  /** Wave 7g: ISO timestamp of last heartbeat — for live-presence dot. */
  last_active_at: string | null;
  /** XP is a running aggregate of session correct_count + bonuses. */
  xp: number;
  streak: number;
  mastered_count: number;
  rank_key: RankKey;
  /** Position in the ranked list (1-indexed) for the requested sort. */
  position: number;
  /** True if this is the lanterne rouge (last place by sort). */
  is_lanterne_rouge: boolean;
};

export type GetCompagnieLeaderboardResponse = {
  sort: LeaderboardSort;
  entries: LeaderboardEntry[];
};

// ─────────────────────────────────────────────────────────────────
// GET /api/compagnie/[id]/feed
// ─────────────────────────────────────────────────────────────────

export type FeedEventKind = "mastery" | "fail" | "rank" | "duel" | "ration";

/** One feed_event row, joined with the actor's display name. */
export type FeedEvent = {
  id: number;
  kind: FeedEventKind;
  actor_id: string;
  actor_display_name: string;
  /** Free-form payload — shape varies by kind. See README "feed_events". */
  payload: Record<string, unknown>;
  created_at: string;
};

export type GetCompagnieFeedResponse = {
  events: FeedEvent[];
  /** Cursor for the next page; null if no more. */
  next_cursor: string | null;
};

// ─────────────────────────────────────────────────────────────────
// Share cards — GET /api/share/[kind]
// ─────────────────────────────────────────────────────────────────

/**
 * Share-card kinds. Each maps to a 1080×1920 PNG variant rendered
 * by @vercel/og from a JSX template. Used for the WhatsApp paste.
 */
export type ShareCardKind = "sceau" | "streak" | "verdict" | "fail";

/**
 * Query string for the share endpoint. The endpoint reads `user`
 * (display_name), `data` (kind-specific JSON), `rank_key`, and a
 * cache-busting `t` (timestamp). Frontend assembles the URL; the
 * server stays type-loose.
 */
export type ShareCardQuery = {
  user: string;
  rank_key?: RankKey;
  /** JSON-encoded payload, kind-specific. */
  data?: string;
  t?: string;
};

// ─────────────────────────────────────────────────────────────────
// Generic error envelope
// ─────────────────────────────────────────────────────────────────
/** Returned on any non-2xx response with a `message`. */
export type ApiError = {
  error: string;
  /** Optional human-readable message in French. */
  message?: string;
};

// ─────────────────────────────────────────────────────────────────
// Phase 4b — Email invites (Resend)
// ─────────────────────────────────────────────────────────────────
//
// POST /api/email/invite
//   Body: { to, compagnie_id }
//   Sends a compagnie invite email to a chosen recipient. The caller
//   must be an authenticated member of the compagnie referenced by
//   compagnie_id. The email contains the compagnie name, sigil, the
//   5-letter invite code, and a deep-link to /compagnie/join?code=...
//
//   When RESEND_API_KEY is unset, the route DEGRADES gracefully:
//   `sent: false` is returned and a warning line is logged. The route
//   still 200s — the FE can show a "no email configured" toast or
//   silently treat it as a no-op. This is the dev-experience the build
//   needs while the API key isn't provisioned yet.
//
export type PostEmailInviteRequest = {
  to: string;
  compagnie_id: string;
};
export type PostEmailInviteResponse = {
  /** True if Resend accepted; false if RESEND_API_KEY unset (graceful degrade). */
  sent: boolean;
  /** The email ID from Resend (if sent). */
  resend_id?: string;
};

// ─────────────────────────────────────────────────────────────────
// Phase 4a — Web Push notifications
// ─────────────────────────────────────────────────────────────────
//
// Subscription lifecycle:
//   1. The PWA service worker calls PushManager.subscribe() with the
//      VAPID public key. Browser returns a PushSubscription object.
//   2. Client POSTs the JSON shape { endpoint, keys, user_agent? } to
//      /api/push/subscribe — we upsert one row per (user_id, endpoint).
//   3. On notification revocation / pushsubscriptionchange, the client
//      DELETEs the stale endpoint and re-subscribes.
//
// Server-side jobs (ration push, J+2 re-engagement) read every row
// for a target user and call web-push send. 410-Gone responses purge
// the row automatically (subscription expired on the push service).
//
// The keys object mirrors the W3C Push API contract — both the public
// auth secret AND the p256dh ECDH public key are needed to encrypt
// payloads under VAPID. Neither is sensitive on its own.
// ─────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────
// POST /api/push/subscribe
// ─────────────────────────────────────────────────────────────────
export type PostPushSubscribeRequest = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
  user_agent?: string;
};
export type PostPushSubscribeResponse = { ok: true };

// ─────────────────────────────────────────────────────────────────
// DELETE /api/push/subscribe
// ─────────────────────────────────────────────────────────────────
export type DeletePushSubscribeRequest = { endpoint: string };
export type DeletePushSubscribeResponse = { ok: true };

// ─────────────────────────────────────────────────────────────────
// POST /api/push/test  — manual smoke-test (calling user only)
// ─────────────────────────────────────────────────────────────────
export type PostPushTestRequest = { title?: string; body?: string };
export type PostPushTestResponse = { sent: number };
