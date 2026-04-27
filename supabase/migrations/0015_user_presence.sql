-- =====================================================================
-- 0015 — user presence (Wave 7g)
--
-- Adds `last_active_at TIMESTAMPTZ` to public.profiles so the FE can
-- render a live-presence green dot next to a user's avatar when their
-- last heartbeat is recent.
--
-- HOW IT'S USED
--   - The browser pings POST /api/heartbeat every ~60s while the tab
--     is active. The endpoint sets last_active_at = NOW() on the
--     caller's profile row.
--   - When other clients fetch profiles (compagnie members,
--     leaderboard entries), they get last_active_at and compute
--     "live" client-side as `now - last_active_at < 5 minutes`.
--   - 5-minute window is generous enough that brief network blips or
--     a tab switch don't drop the dot, but tight enough that a closed
--     browser fades within a few minutes.
--
-- WHY NULLABLE
--   Existing rows (created before this migration) get NULL. NULL is
--   treated as "never active" by the client → no green dot. They flip
--   to "live" on their next heartbeat.
--
-- WHY NOT A SEPARATE TABLE
--   We considered `presence(user_id, last_active_at)` so the
--   high-frequency UPDATE doesn't churn the profiles row. With ≤50
--   members per compagnie and a 60s heartbeat, that's < 1 UPDATE/s
--   per user — Postgres handles it fine, and keeping presence on
--   profiles means one less JOIN for every member-list read.
-- =====================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS last_active_at TIMESTAMPTZ;

COMMENT ON COLUMN public.profiles.last_active_at IS
  'Last heartbeat timestamp from the FE. Used by other clients to compute the live-presence indicator (green dot). NULL = never seen.';

-- Index lets compagnie/leaderboard reads filter "active recently"
-- cheaply if we ever add a "X are online" header. Not strictly needed
-- for current usage (we always SELECT all members anyway) but the
-- partial index on non-NULL keeps it tiny.
CREATE INDEX IF NOT EXISTS profiles_last_active_at_idx
  ON public.profiles (last_active_at)
  WHERE last_active_at IS NOT NULL;
