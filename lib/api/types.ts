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
// Generic error envelope
// ─────────────────────────────────────────────────────────────────
/** Returned on any non-2xx response with a `message`. */
export type ApiError = {
  error: string;
  /** Optional human-readable message in French. */
  message?: string;
};
