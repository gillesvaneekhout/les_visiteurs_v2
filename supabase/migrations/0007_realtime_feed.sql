-- =====================================================================
-- Migration 0007: Realtime feed + leader-promotion helper (Wave 2a)
-- =====================================================================
--
-- WHAT
--   Two pieces of plumbing the Wave 2a (compagnies API) layer needs:
--
--   1. Add public.feed_events to the `supabase_realtime` publication so
--      the frontend can subscribe to live banter inserts via Supabase
--      Realtime.
--
--   2. promote_oldest_member_to_leader(p_compagnie_id) — a SECURITY
--      DEFINER SQL function that atomically picks the oldest-joined
--      non-leader member of a compagnie and promotes them to leader.
--      Used by the "leave compagnie" flow when the departing user is
--      the only leader and there are still members remaining.
--
-- WHY THIS MIGRATION EXISTS
--   The Wave 1a base schema had everything we needed for the data, but
--   the realtime publication wasn't wired (Supabase doesn't auto-add
--   tables to the publication; you have to opt-in per table). And the
--   atomic leader-promotion logic needs to run inside Postgres rather
--   than the API layer because:
--     - It needs to read compagnie_members and write to compagnie_members
--       in the same transaction window.
--     - The compagnie_members UPDATE policy is intentionally absent
--       (member-promotion is server-controlled, not user-controlled).
--       SECURITY DEFINER lets us bypass that without weakening RLS.
--
-- IDEMPOTENCY
--   - The publication ALTER is wrapped in a DO block that catches the
--     "is already member of publication" error so re-running this is
--     a no-op.
--   - The function uses CREATE OR REPLACE.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Realtime publication: feed_events
--
-- Supabase ships a pre-created publication called `supabase_realtime`.
-- Adding a table here is what makes Realtime stream INSERT/UPDATE/DELETE
-- changes for that table over the websocket. RLS still applies on read,
-- so non-members of a compagnie won't actually receive its events.
-- ---------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.feed_events;
EXCEPTION
  -- If the table is already in the publication, we get
  -- "relation 'public.feed_events' is already member of publication
  -- 'supabase_realtime'" — swallow it so the migration is idempotent.
  WHEN duplicate_object THEN NULL;
END;
$$;


-- ---------------------------------------------------------------------
-- 2. promote_oldest_member_to_leader(p_compagnie_id UUID) RETURNS UUID
--
-- Called by the leave-compagnie flow when the user leaving is the
-- compagnie's leader AND there are other members. We promote the
-- oldest-joined non-leader member to leader so the compagnie always
-- has at least one leader.
--
-- Returns the user_id of the newly promoted leader, or NULL if no
-- candidate exists (e.g. the compagnie was empty after the leader left
-- — handled separately by deleting the compagnie outright).
--
-- Why SECURITY DEFINER
--   The compagnie_members RLS policies don't expose UPDATE to end-users
--   (intentional — promotion shouldn't be a client-side operation). To
--   write the new role from inside an API call we either need a service-
--   role client (extra round-trip, key sprawl) or a SECURITY DEFINER
--   helper that runs as the function owner. The latter keeps all the
--   atomicity inside one SQL call and lets the API layer use the
--   regular cookie-bound client throughout.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.promote_oldest_member_to_leader(
  p_compagnie_id UUID
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
-- Lock down search_path to prevent shadowing attacks.
SET search_path = ''
AS $$
DECLARE
  promoted_user_id UUID;
BEGIN
  -- Pick the oldest-joined member who isn't already a leader. If
  -- everyone left is a leader (multi-leader future), skip.
  SELECT cm.user_id
  INTO promoted_user_id
  FROM public.compagnie_members AS cm
  WHERE cm.compagnie_id = p_compagnie_id
    AND cm.role         = 'member'
  ORDER BY cm.joined_at ASC
  LIMIT 1;

  IF promoted_user_id IS NULL THEN
    RETURN NULL;
  END IF;

  UPDATE public.compagnie_members
  SET role = 'leader'
  WHERE compagnie_id = p_compagnie_id
    AND user_id      = promoted_user_id;

  RETURN promoted_user_id;
END;
$$;

COMMENT ON FUNCTION public.promote_oldest_member_to_leader IS
  'Promotes the oldest-joined non-leader member of a compagnie to leader. Returns the new leader user_id, or NULL if no candidate. Called by the leave-compagnie API flow when the leaving user was the (sole) leader.';
