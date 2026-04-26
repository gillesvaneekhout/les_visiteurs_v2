-- =====================================================================
-- Grimoire — seed data
-- =====================================================================
--
-- The QUOTE CORPUS is NOT seeded here. By project decision the corpus
-- is a static TypeScript source at lib/seed/quotes.ts (40 curated
-- quotes across the trilogy). The DB only stores user state and
-- references quote IDs as TEXT — see supabase/migrations/0002_tables.sql.
--
-- What this file DOES seed:
--   A test compagnie ("Les Compagnons de Test", invite code 'TESTS') so
--   Gilles has something to verify against once he runs through the app.
--
-- This script is IDEMPOTENT — re-running it should be a no-op (uses
-- ON CONFLICT DO NOTHING everywhere).
--
-- CHICKEN-AND-EGG NOTE
-- --------------------
-- compagnies.created_by must reference a real auth.users.id, which
-- only exists AFTER you sign up via the magic-link flow at least once.
-- The DO block below detects whether any auth.users rows exist and
-- skips with a notice if not — so the file is safe to run before any
-- signup, and useful once you've signed up.
--
-- HOW TO USE
--   Method A (Dashboard SQL editor):
--     1. Sign up via the app at least once (creates auth.users row).
--     2. Open Supabase Dashboard → SQL Editor → paste this file → Run.
--
--   Method B (Supabase CLI):
--     supabase db reset    -- destructive, applies migrations + seed
--     # OR, after manual migrate:
--     psql "$SUPABASE_DB_URL" -f supabase/seed.sql
-- =====================================================================

DO $$
DECLARE
  -- Pick the OLDEST signed-up user as the compagnie creator. In a
  -- fresh project that's whoever Gilles signs in with first.
  v_seed_user_id UUID;
BEGIN
  SELECT id
  INTO   v_seed_user_id
  FROM   auth.users
  ORDER  BY created_at ASC
  LIMIT  1;

  IF v_seed_user_id IS NULL THEN
    RAISE NOTICE 'No auth.users rows yet — skipping test compagnie seed. Sign up first, then re-run this file.';
    RETURN;
  END IF;

  -- Insert the test compagnie. ON CONFLICT on the unique invite_code
  -- keeps this idempotent even though the table PK is a UUID.
  INSERT INTO public.compagnies (name, sigil, ration_hour, invite_code, created_by)
  VALUES ('Les Compagnons de Test', '⚜', 20, 'TESTS', v_seed_user_id)
  ON CONFLICT (invite_code) DO NOTHING;

  -- Note: the handle_new_compagnie trigger automatically adds
  -- v_seed_user_id to compagnie_members with role='leader' on insert.
  -- We don't need to do that explicitly here.

  RAISE NOTICE 'Seed complete. Test compagnie "Les Compagnons de Test" with invite code TESTS is ready.';
END;
$$;
