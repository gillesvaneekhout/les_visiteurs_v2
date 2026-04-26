-- =====================================================================
-- Migration 0005: Triggers
-- =====================================================================
--
-- WHAT
--   Three triggers that close gaps the schema alone can't enforce:
--
--   1. handle_new_user
--      AFTER INSERT on auth.users → INSERT row into public.profiles
--      with a sane display_name (derived from email).
--
--   2. handle_new_compagnie
--      AFTER INSERT on public.compagnies → INSERT into compagnie_members
--      with role='leader' so the creator is always a member of their
--      own compagnie.
--
--   3. enforce_compagnie_member_limit
--      BEFORE INSERT on public.compagnie_members → reject the insert
--      if the compagnie already has 5 members. CHECK constraints can't
--      reference COUNT(*), hence a trigger.
--
-- WHY SECURITY DEFINER
--   Triggers fire on behalf of whoever caused the INSERT (which might
--   be an anon user signing up). To insert into public.profiles or
--   compagnie_members from inside a trigger we need to bypass RLS,
--   which is exactly what SECURITY DEFINER does — runs the function
--   body with the privileges of the function OWNER (postgres / supabase
--   admin), not the caller.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. handle_new_user — auto-provision a profile on signup
--
-- Supabase Auth creates rows in auth.users. We mirror that into
-- public.profiles so the rest of the app has somewhere to attach
-- display_name, voice_pref, etc.
--
-- display_name derivation: prefer raw_user_meta_data->>'display_name'
-- (set if the FE collected it during signup), else fall back to the
-- part of the email before @, else fall back to "Visiteur".
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  derived_name TEXT;
BEGIN
  derived_name := COALESCE(
    NEW.raw_user_meta_data->>'display_name',
    split_part(NEW.email, '@', 1),
    'Visiteur'
  );

  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, derived_name)
  -- ON CONFLICT in case the trigger fires twice somehow (defensive).
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Drop-and-recreate so the migration is idempotent.
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

COMMENT ON FUNCTION public.handle_new_user IS
  'Auto-creates a public.profiles row when a new auth.users row appears.';


-- ---------------------------------------------------------------------
-- 2. handle_new_compagnie — add the creator as leader
--
-- The compagnies INSERT policy enforces created_by = auth.uid(). After
-- the row is in, we want compagnie_members to have a (compagnie_id,
-- created_by, 'leader') row automatically.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_compagnie()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.compagnie_members (compagnie_id, user_id, role)
  VALUES (NEW.id, NEW.created_by, 'leader')
  ON CONFLICT (compagnie_id, user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_compagnie_created ON public.compagnies;
CREATE TRIGGER on_compagnie_created
  AFTER INSERT ON public.compagnies
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_compagnie();

COMMENT ON FUNCTION public.handle_new_compagnie IS
  'Adds the creator of a compagnie as its leader in compagnie_members.';


-- ---------------------------------------------------------------------
-- 3. enforce_compagnie_member_limit — cap at 5 members
--
-- Why a trigger and not a CHECK?
--   CHECK constraints in Postgres can only reference values from the
--   row being inserted/updated, never aggregates over the table. To
--   say "no more than 5 rows for this compagnie" we need a function
--   that can run COUNT(*).
--
-- Why BEFORE INSERT?
--   We want to reject the INSERT before any other side-effects (RLS
--   checks already passed by the time we get here, but failing fast
--   means clearer errors and no partial work).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_compagnie_member_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  current_count INT;
BEGIN
  SELECT COUNT(*)
  INTO current_count
  FROM public.compagnie_members
  WHERE compagnie_id = NEW.compagnie_id;

  IF current_count >= 5 THEN
    -- 23514 = check_violation. Picked so the FE can detect this
    -- specific failure mode by SQLSTATE if needed.
    RAISE EXCEPTION 'Compagnie % already has the maximum of 5 members', NEW.compagnie_id
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS enforce_compagnie_member_limit ON public.compagnie_members;
CREATE TRIGGER enforce_compagnie_member_limit
  BEFORE INSERT ON public.compagnie_members
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_compagnie_member_limit();

COMMENT ON FUNCTION public.enforce_compagnie_member_limit IS
  'Rejects inserts into compagnie_members when the compagnie already has 5 members.';
