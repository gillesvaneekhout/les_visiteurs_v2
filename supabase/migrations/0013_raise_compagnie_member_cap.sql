-- =====================================================================
-- 0013 — drop the 5-member compagnie cap trigger
--
-- Why this migration exists
-- -------------------------
-- Wave 1 capped compagnies at 5 members ("≤ 5 chevaliers au feu") via
-- a BEFORE INSERT trigger on public.compagnie_members (see
-- 0005_triggers.sql, function enforce_compagnie_member_limit). That
-- was a deliberate "small intimate friend group" design choice.
--
-- Real-world feedback: Gilles' actual friend groups are bigger, the
-- 5-cap is a friction point, and a small private app has no abuse
-- vector that benefits from such a tight limit. So:
--
--   1. We DROP the trigger here so the DB no longer rejects inserts
--      past 5.
--   2. The application keeps a SOFT cap at 50 (lib/server/compagnie.ts
--      COMPAGNIE_MAX_MEMBERS) — enough for any real group, prevents
--      accidental abuse from scripts. The cap is enforced server-side
--      via a count() pre-check in joinCompagnie() before insertion.
--   3. Existing compagnies with 5 members are unaffected; new ones can
--      now grow to 50.
--
-- Reverting
-- ---------
-- To restore the cap: re-create the trigger from 0005_triggers.sql
-- (the function definition stays — only the trigger binding is
-- removed here, so it can be re-bound later without re-defining).
-- =====================================================================

DROP TRIGGER IF EXISTS enforce_compagnie_member_limit
  ON public.compagnie_members;

-- We intentionally do NOT drop the function. Keeping it lets us
-- re-attach the trigger in a future migration if the friction model
-- changes. The function is harmless on its own.
