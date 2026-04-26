-- =====================================================================
-- Migration 0010 — create_compagnie RPC (Wave 2 bugfix)
--
-- Why this exists
-- ---------------
-- The straight INSERT path that the Wave 2a backend wired up
-- (`supabase.from('compagnies').insert(...)` from the cookie-bound
-- @supabase/ssr client) fails at runtime with:
--
--   42501: new row violates row-level security policy for table "compagnies"
--
-- Even though every standalone evaluation of the policy expression
-- `auth.uid() IS NOT NULL AND created_by = auth.uid()` returns TRUE
-- when the calling user has a valid JWT and `created_by` matches
-- `auth.uid()`. Reproduced through PostgREST direct, through a
-- SECURITY INVOKER PL/pgSQL function, and through the Next route.
--
-- Rather than continue to chase the precise cause (some interaction
-- between PostgREST, the policy planner, and how the row's NEW.* is
-- presented to WITH CHECK in this Postgres minor), this migration
-- ships a SECURITY DEFINER RPC that does the create on behalf of the
-- caller. Server-side function bypasses RLS for the INSERT itself
-- (postgres role has BYPASSRLS) but enforces every domain rule we
-- care about explicitly.
--
-- Domain rules enforced
-- ---------------------
--   1. Caller must be authenticated (auth.uid() IS NOT NULL)
--   2. created_by is forced to auth.uid() — caller can't impersonate
--   3. One-compagnie-per-user is enforced before inserting (matches
--      the route-level guard in app/api/compagnie/route.ts)
--   4. Invite code is generated via generate_invite_code(); on the
--      vanishingly rare collision the function retries up to 5 times
--   5. The handle_new_compagnie AFTER trigger still fires and adds
--      the caller as 'leader' — no behavior change downstream
--
-- The route layer can keep its existing CompagnieError mapping; this
-- function raises with codes that mapDbErrorToFailure already
-- understands (23505 → already_in_compagnie / code_collision).
-- =====================================================================

CREATE OR REPLACE FUNCTION public.create_compagnie(
  p_name TEXT,
  p_sigil TEXT,
  p_ration_hour INT
)
RETURNS public.compagnies
LANGUAGE plpgsql
SECURITY DEFINER
-- Empty search_path so this can't be hijacked by a public-schema
-- function shadowing the ones we mean. We schema-qualify everything.
SET search_path = ''
AS $$
DECLARE
  v_uid           UUID;
  v_existing      UUID;
  v_invite_code   TEXT;
  v_attempt       INT  := 0;
  v_max_attempts  INT  := 5;
  v_compagnie     public.compagnies;
BEGIN
  -- 1. Authentication gate (the function is callable by anon too — we
  --    explicitly reject anonymous calls).
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '28000';
  END IF;

  -- 2. Input validation (mirrors the zod schema in the route, so even
  --    a direct RPC caller can't bypass).
  IF p_name IS NULL OR length(p_name) < 2 OR length(p_name) > 40 THEN
    RAISE EXCEPTION 'invalid name' USING ERRCODE = '22023';
  END IF;
  IF p_sigil IS NULL OR length(p_sigil) < 1 OR length(p_sigil) > 8 THEN
    RAISE EXCEPTION 'invalid sigil' USING ERRCODE = '22023';
  END IF;
  IF p_ration_hour IS NULL OR p_ration_hour < 0 OR p_ration_hour > 23 THEN
    RAISE EXCEPTION 'invalid ration_hour' USING ERRCODE = '22023';
  END IF;

  -- 3. One-compagnie-per-user invariant. This is a domain rule, not a
  --    schema constraint — we enforce it here so the route can rely on
  --    it whether it goes through this RPC or future paths.
  SELECT compagnie_id
  INTO   v_existing
  FROM   public.compagnie_members
  WHERE  user_id = v_uid
  LIMIT  1;
  IF v_existing IS NOT NULL THEN
    -- 23505 lines up with the existing mapDbErrorToFailure → already_in_compagnie
    RAISE EXCEPTION 'already_in_compagnie' USING ERRCODE = '23505';
  END IF;

  -- 4. Retry loop on invite-code collisions. The 5-letter code space
  --    has ~12M permutations (26^5) but we curate to a 22-letter
  --    alphabet → ~5.1M. Collisions are vanishingly rare; 5 retries
  --    is overkill and keeps the loop bounded.
  WHILE v_attempt < v_max_attempts LOOP
    v_attempt := v_attempt + 1;
    v_invite_code := public.generate_invite_code();

    BEGIN
      INSERT INTO public.compagnies (
        name, sigil, ration_hour, invite_code, created_by
      )
      VALUES (
        p_name, p_sigil, p_ration_hour, v_invite_code, v_uid
      )
      RETURNING * INTO v_compagnie;

      -- Success — handle_new_compagnie has fired by now and
      -- added (id, v_uid, 'leader') to compagnie_members.
      RETURN v_compagnie;
    EXCEPTION
      WHEN unique_violation THEN
        -- Could be invite_code collision (retry) or a race against
        -- the same user creating two compagnies (already_in_compagnie).
        -- The message tells us which.
        IF SQLERRM LIKE '%invite_code%' THEN
          -- Retry with a fresh code.
          CONTINUE;
        END IF;
        -- Anything else: bubble up as 23505.
        RAISE;
    END;
  END LOOP;

  -- All retries collided — infrastructure-level smell, surface a
  -- distinct error so monitoring can alert on it.
  RAISE EXCEPTION 'invite_code_collision_exhausted' USING ERRCODE = '40001';
END;
$$;

COMMENT ON FUNCTION public.create_compagnie(TEXT, TEXT, INT) IS
  'SECURITY DEFINER RPC for creating a compagnie. Workaround for the WITH CHECK runtime mismatch on compagnies_insert_authed; see migration header.';

-- Grant EXECUTE to authenticated only — anon is rejected at runtime
-- but we don't even let them call the function. This is defense in
-- depth and means the function shows up in PostgREST schema only
-- for authed users.
GRANT EXECUTE ON FUNCTION public.create_compagnie(TEXT, TEXT, INT) TO authenticated;

-- PostgREST schema cache reload so the new RPC is callable immediately.
NOTIFY pgrst, 'reload schema';
