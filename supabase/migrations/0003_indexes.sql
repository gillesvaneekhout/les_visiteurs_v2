-- =====================================================================
-- Migration 0003: Indexes (uniqueness + lookup performance)
-- =====================================================================
--
-- WHAT
--   Adds the partial unique indexes that enforce the solo-XOR-group
--   uniqueness rule on rations, plus secondary indexes that speed up
--   the most common app queries (feed scrolls, mastery lookups, etc.).
--
-- WHY
--   - Partial unique indexes encode "one solo ration per user per day"
--     and "one group ration per compagnie per day" without blocking
--     the table-level CHECK constraint that already enforces XOR.
--   - Secondary indexes target the access patterns we know the app
--     uses (described per-index below).
--
-- COST
--   Each index speeds up reads but slows down writes. We're keeping
--   this list intentionally tight — only indexes the app will actually
--   hit at MVP.
-- =====================================================================


-- ---------------------------------------------------------------------
-- rations: partial unique indexes
--
-- Two separate indexes because we want:
--   (a) at most one SOLO ration per (date, user_id), AND
--   (b) at most one GROUP ration per (date, compagnie_id).
-- A simple UNIQUE(date, compagnie_id) won't work because compagnie_id
-- is NULL for solos, and Postgres treats NULLs as distinct in unique
-- indexes by default — meaning multiple NULL/NULL/same-date rows
-- would all be allowed.
-- ---------------------------------------------------------------------
CREATE UNIQUE INDEX IF NOT EXISTS rations_solo_unique_per_day
  ON public.rations (date, user_id)
  WHERE compagnie_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS rations_compagnie_unique_per_day
  ON public.rations (date, compagnie_id)
  WHERE compagnie_id IS NOT NULL;


-- ---------------------------------------------------------------------
-- compagnie_members: membership lookups
--
-- The compound PK already covers (compagnie_id, user_id). We add a
-- standalone user_id index because RLS policies on profiles/feed_events
-- ask "what compagnies is this user in?", which scans by user_id.
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS compagnie_members_user_id_idx
  ON public.compagnie_members (user_id);


-- ---------------------------------------------------------------------
-- feed_events: timeline query
--
-- The feed reads "give me the last 50 events for compagnie X ordered
-- by created_at DESC". A composite index on (compagnie_id, created_at
-- DESC) makes that a single index scan.
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS feed_events_compagnie_recent_idx
  ON public.feed_events (compagnie_id, created_at DESC);


-- ---------------------------------------------------------------------
-- mastery: per-user lookups by state
--
-- The HUD/rank screen counts how many quotes a user has mastered. A
-- partial index on user_id WHERE state='mastered' makes that a tiny
-- index scan instead of a full table scan once data grows.
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS mastery_user_mastered_idx
  ON public.mastery (user_id)
  WHERE state = 'mastered';


-- ---------------------------------------------------------------------
-- sessions: per-user-per-day lookups for streak logic
--
-- Streak computation queries: "did this user have a session with
-- correct_count >= 4 on date X?". We index (user_id, completed_at).
-- ---------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS sessions_user_completed_idx
  ON public.sessions (user_id, completed_at DESC);


-- ---------------------------------------------------------------------
-- compagnies: invite-code lookup
--
-- The "join by code" flow reads compagnies WHERE invite_code = $1.
-- We already have a UNIQUE constraint on invite_code which Postgres
-- backs with an index — no extra index needed here, but we leave the
-- comment for posterity.
-- ---------------------------------------------------------------------
-- (intentionally empty — UNIQUE constraint provides the index)
