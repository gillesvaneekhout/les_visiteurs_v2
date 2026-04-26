-- =====================================================================
-- Migration 0004: Row-Level Security (RLS) policies
-- =====================================================================
--
-- WHAT
--   Enables RLS on every public table and defines the access policies
--   each table needs. RLS is Postgres' way of saying "even though my
--   API key can technically read this table, the policy decides which
--   rows actually come back."
--
-- WHY THIS MATTERS
--   With Supabase's default architecture, the FRONTEND uses the anon
--   key to talk to Postgres directly. RLS is the ONLY thing standing
--   between an authenticated user and someone else's data. Every table
--   below MUST have:
--     1. RLS enabled (ENABLE ROW LEVEL SECURITY)
--     2. At least one policy per operation we want to allow
--   If either is missing, the table will return zero rows for non-
--   service-role queries — which fails-closed (safer) but also means
--   the app silently won't work.
--
-- THE RECURSION PROBLEM
--   Some RLS policies need to ask "are you a member of compagnie X?"
--   That requires reading compagnie_members. But compagnie_members
--   has its own RLS policy that ALSO needs to ask "are you a member
--   of compagnie X?" — recursive. Postgres will reject that with
--   "infinite recursion detected in policy for relation".
--
--   Standard fix: define a SECURITY DEFINER helper function. Inside
--   the function the recursion stops because SECURITY DEFINER runs as
--   the function owner (postgres) and therefore bypasses RLS for that
--   specific lookup.
--
-- WHO IS auth.uid()?
--   It's a Supabase-provided function returning the UUID of the
--   currently-authenticated user (or NULL for anon). Every policy here
--   uses it to scope rows to "your" data.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Helper: is_compagnie_member(compagnie UUID, user UUID)
--
-- Returns TRUE if `user` is a row in compagnie_members for `compagnie`.
-- SECURITY DEFINER + setting search_path to '' makes this safe to call
-- from any policy without triggering recursion.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_compagnie_member(
  p_compagnie_id UUID,
  p_user_id      UUID
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
-- Lock down search_path to avoid hijack via shadowed schemas.
SET search_path = ''
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.compagnie_members AS cm
    WHERE cm.compagnie_id = p_compagnie_id
      AND cm.user_id      = p_user_id
  );
$$;

COMMENT ON FUNCTION public.is_compagnie_member IS
  'SECURITY DEFINER membership check. Used by RLS policies to break recursion when policies on compagnie_members reference compagnie_members.';


-- ---------------------------------------------------------------------
-- Helper: is_compagnie_leader(compagnie UUID, user UUID)
--
-- Same pattern as above but checks role='leader'. Used for UPDATE/
-- DELETE policies on compagnies and compagnie_members.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_compagnie_leader(
  p_compagnie_id UUID,
  p_user_id      UUID
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.compagnie_members AS cm
    WHERE cm.compagnie_id = p_compagnie_id
      AND cm.user_id      = p_user_id
      AND cm.role         = 'leader'
  );
$$;

COMMENT ON FUNCTION public.is_compagnie_leader IS
  'SECURITY DEFINER leader check. Used by UPDATE/DELETE policies on compagnies.';


-- ---------------------------------------------------------------------
-- Helper: shares_compagnie_with(other_user UUID)
--
-- Returns TRUE if the CURRENT user (auth.uid()) shares at least one
-- compagnie with `other_user`. Used by the profiles SELECT policy so
-- you can see your friends' display_name in the leaderboard.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.shares_compagnie_with(
  p_other_user UUID
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.compagnie_members AS me
    JOIN public.compagnie_members AS them
      ON me.compagnie_id = them.compagnie_id
    WHERE me.user_id   = auth.uid()
      AND them.user_id = p_other_user
  );
$$;

COMMENT ON FUNCTION public.shares_compagnie_with IS
  'SECURITY DEFINER check: does auth.uid() share a compagnie with p_other_user?';


-- =====================================================================
-- profiles
-- =====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- SELECT: you can see your own profile + the profiles of anyone you
-- share a compagnie with.
CREATE POLICY profiles_select_self_or_compagnie_mate ON public.profiles
  FOR SELECT
  USING (
    id = auth.uid()
    OR public.shares_compagnie_with(id)
  );

-- INSERT: profiles are created exclusively by the handle_new_user
-- trigger (SECURITY DEFINER), so we deliberately leave NO insert policy
-- for end-users. The trigger bypasses RLS by virtue of running as
-- table owner. This protects against someone forging a profile row.

-- UPDATE: you can only edit your own profile.
CREATE POLICY profiles_update_self ON public.profiles
  FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- DELETE: nobody. Profiles are removed via auth.users CASCADE on
-- account deletion.


-- =====================================================================
-- mastery
-- =====================================================================
ALTER TABLE public.mastery ENABLE ROW LEVEL SECURITY;

-- All operations are self-only. The user reads, inserts, and updates
-- their own mastery rows; nobody else ever touches them.
CREATE POLICY mastery_select_self ON public.mastery
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY mastery_insert_self ON public.mastery
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY mastery_update_self ON public.mastery
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- DELETE: not exposed to users (CASCADE on account deletion handles it).


-- =====================================================================
-- sessions
-- =====================================================================
ALTER TABLE public.sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY sessions_select_self ON public.sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY sessions_insert_self ON public.sessions
  FOR INSERT WITH CHECK (user_id = auth.uid());

-- No UPDATE/DELETE policies — sessions are append-only.


-- =====================================================================
-- streaks
-- =====================================================================
ALTER TABLE public.streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY streaks_select_self ON public.streaks
  FOR SELECT USING (user_id = auth.uid());

-- INSERT/UPDATE: in practice the app upserts streaks. We allow both,
-- gated to self.
CREATE POLICY streaks_insert_self ON public.streaks
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY streaks_update_self ON public.streaks
  FOR UPDATE
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());


-- =====================================================================
-- compagnies
-- =====================================================================
ALTER TABLE public.compagnies ENABLE ROW LEVEL SECURITY;

-- SELECT: only members of the compagnie can read its row.
CREATE POLICY compagnies_select_member ON public.compagnies
  FOR SELECT
  USING (public.is_compagnie_member(id, auth.uid()));

-- INSERT: any authenticated user can create a compagnie. After insert,
-- the handle_new_compagnie trigger (0005) adds them as leader. The
-- WITH CHECK enforces created_by = self so a user can't create a
-- compagnie attributed to someone else.
CREATE POLICY compagnies_insert_authed ON public.compagnies
  FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL AND created_by = auth.uid());

-- UPDATE: only a leader can rename / change sigil / change ration_hour.
CREATE POLICY compagnies_update_leader ON public.compagnies
  FOR UPDATE
  USING (public.is_compagnie_leader(id, auth.uid()))
  WITH CHECK (public.is_compagnie_leader(id, auth.uid()));

-- DELETE: only a leader can disband.
CREATE POLICY compagnies_delete_leader ON public.compagnies
  FOR DELETE
  USING (public.is_compagnie_leader(id, auth.uid()));


-- =====================================================================
-- compagnie_members
-- =====================================================================
ALTER TABLE public.compagnie_members ENABLE ROW LEVEL SECURITY;

-- SELECT: you can see members of compagnies you belong to.
CREATE POLICY compagnie_members_select_same_compagnie ON public.compagnie_members
  FOR SELECT
  USING (public.is_compagnie_member(compagnie_id, auth.uid()));

-- INSERT: two valid paths.
--   1. The handle_new_compagnie trigger inserts the leader row
--      (bypasses RLS because SECURITY DEFINER).
--   2. A leader can add a member to their compagnie.
-- We do NOT allow a user to add themselves directly via this table.
-- The "join by invite code" flow goes through a SECURITY DEFINER RPC
-- which lets us validate the code AND check the 5-member cap atomically.
CREATE POLICY compagnie_members_insert_leader ON public.compagnie_members
  FOR INSERT
  WITH CHECK (public.is_compagnie_leader(compagnie_id, auth.uid()));

-- DELETE: a leader can remove anyone; a member can remove themselves
-- (the "leave compagnie" flow).
CREATE POLICY compagnie_members_delete_leader_or_self ON public.compagnie_members
  FOR DELETE
  USING (
    public.is_compagnie_leader(compagnie_id, auth.uid())
    OR user_id = auth.uid()
  );

-- UPDATE: not exposed to end-users in MVP. Promoting a member to leader
-- is a future feature.


-- =====================================================================
-- feed_events
-- =====================================================================
ALTER TABLE public.feed_events ENABLE ROW LEVEL SECURITY;

-- SELECT: only members of the compagnie can read its feed.
CREATE POLICY feed_events_select_member ON public.feed_events
  FOR SELECT
  USING (public.is_compagnie_member(compagnie_id, auth.uid()));

-- INSERT: a user can post events to their own compagnie, AND only as
-- themselves (actor_id = auth.uid()).
CREATE POLICY feed_events_insert_self_member ON public.feed_events
  FOR INSERT
  WITH CHECK (
    actor_id = auth.uid()
    AND public.is_compagnie_member(compagnie_id, auth.uid())
  );

-- No UPDATE/DELETE — feed is append-only.


-- =====================================================================
-- rations
-- =====================================================================
ALTER TABLE public.rations ENABLE ROW LEVEL SECURITY;

-- SELECT: solo rations visible to the owner; group rations visible to
-- members.
CREATE POLICY rations_select_owner_or_member ON public.rations
  FOR SELECT
  USING (
    -- Solo: I'm the user.
    (compagnie_id IS NULL AND user_id = auth.uid())
    -- Group: I'm a member.
    OR (compagnie_id IS NOT NULL AND public.is_compagnie_member(compagnie_id, auth.uid()))
  );

-- INSERT: NO policy for regular users. Rations are produced exclusively
-- by the daily cron (Wave 1b) running with the service_role key. The
-- service_role key BYPASSES RLS, so no policy is needed for it. End-
-- users without a policy = "INSERT denied", which is exactly what we
-- want.


-- =====================================================================
-- Service-role note
-- =====================================================================
-- The Supabase service_role key bypasses RLS automatically. That's how
-- the ration cron, the seed script, and admin tooling work. NEVER ship
-- the service_role key to the browser — it should only live in server-
-- side env (.env.local SUPABASE_SERVICE_ROLE_KEY).
