-- =====================================================================
-- 0012 — profiles_insert_self
--
-- Why this migration exists
-- -------------------------
-- Wave 1 shipped only SELECT + UPDATE policies on public.profiles
-- (migration 0004), assuming every profile row is created by the
-- handle_new_user trigger that fires AFTER INSERT on auth.users (the
-- trigger uses SECURITY DEFINER so it bypasses RLS — that path always
-- works).
--
-- Edge case Gilles hit when wiping his account for a fresh-onboarding
-- demo: the handle_new_user trigger only fires once, on signup. If the
-- profile row is later deleted (manual cleanup, future admin tool,
-- migration accident), the only way to recreate it is from the
-- application side via the user's own Supabase client — which is
-- subject to RLS. With no INSERT policy, that INSERT fails silently
-- and the user sees "Mise à jour refusée." mid-onboarding.
--
-- This policy lets an authenticated user INSERT their OWN profile row
-- (and only their own — the WITH CHECK pins id to auth.uid()). It's
-- the same self-only constraint as the existing UPDATE policy.
--
-- Combined with the PATCH /api/profile route switching from .update()
-- to .upsert() (same-PR change), the onboarding flow now self-heals
-- when the profile row is missing for any reason.
-- =====================================================================

CREATE POLICY profiles_insert_self ON public.profiles
  FOR INSERT
  WITH CHECK (id = auth.uid());
