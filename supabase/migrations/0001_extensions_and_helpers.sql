-- =====================================================================
-- Migration 0001: Extensions and helper functions
-- =====================================================================
--
-- WHAT
--   Enables Postgres extensions we depend on and defines a small helper
--   function used by the schema (an invite-code generator).
--
-- WHY
--   Supabase Postgres ships with most extensions installed but not all are
--   enabled per-project. We enable them up-front so later migrations can
--   safely call gen_random_uuid() etc. without surprises.
--
-- HOW IT'S APPLIED
--   Run this BEFORE 0002_tables.sql. Each block is idempotent — re-running
--   it should produce no errors and no side-effects.
-- =====================================================================


-- ---------------------------------------------------------------------
-- pgcrypto: provides gen_random_uuid() for UUID primary keys.
-- Supabase enables this by default on new projects, but we make it
-- explicit so the migration is self-contained and reproducible on a
-- bare Postgres install.
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto;


-- ---------------------------------------------------------------------
-- generate_invite_code()
--
-- Returns a 5-character UPPERCASE A-Z code (e.g. 'TWIST', 'GRMRE').
-- We exclude vowels-that-make-rude-words and ambiguous chars (I/O/0/1)
-- by sticking to a curated alphabet of 24 letters. Even at 24^5 that
-- gives ~7.9M combinations — plenty of headroom for a small group app.
--
-- Why a function instead of inlining?
--   - Easier to retry on collision (the unique index will reject dupes
--     and the calling code can call this again).
--   - Clear naming/intent for anyone reading the schema.
--
-- Note: we do NOT auto-assign this in the compagnies table default —
-- the API layer is responsible for calling generate_invite_code() and
-- retrying on the (rare) UNIQUE-violation collision. That keeps the
-- retry logic in one place (TypeScript) instead of split between SQL
-- and app code.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.generate_invite_code()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  -- Curated alphabet: skip I, O, U, Y to avoid rude/awkward outputs and
  -- skip 0/1-lookalikes for legibility when typed.
  alphabet TEXT := 'ABCDEFGHJKLMNPQRSTVWXZ';
  result   TEXT := '';
  i        INT;
BEGIN
  FOR i IN 1..5 LOOP
    -- random() returns float [0,1); we map that into [1, length(alphabet)].
    result := result || substr(
      alphabet,
      1 + floor(random() * length(alphabet))::int,
      1
    );
  END LOOP;
  RETURN result;
END;
$$;

COMMENT ON FUNCTION public.generate_invite_code() IS
  'Returns a 5-letter uppercase invite code from a 22-letter curated alphabet. The API layer calls this and retries on UNIQUE collision.';
