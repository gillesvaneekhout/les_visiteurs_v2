-- =====================================================================
-- 0014 — user-uploaded avatars (Wave 7f)
--
-- Two pieces:
--   1. Add `avatar_url TEXT` (nullable) to public.profiles. When NULL,
--      the FE falls back to the favorite_character portrait. When set,
--      it's the public URL of an object in the new `avatars` bucket.
--   2. Create the `avatars` storage bucket. Public-read, self-write
--      (any authenticated user can INSERT/UPDATE/DELETE objects under
--      their own user-id-prefixed path, e.g. `<user-id>/photo.png`).
--
-- Why public-read
--   Avatars are 50x50-ish images shown in HUD / leaderboard / verdict
--   drawer / banter feed. We want them to load via plain <img src=...>
--   without signed-URL roundtrips. Privacy is not a concern (these are
--   profile pictures the user chose to upload, intended to be visible
--   to other compagnie members + on share cards).
--
-- Why per-user folders
--   Storage path: `<user-id>/<filename>`. The RLS policies pin the
--   first path segment to auth.uid(), so users can ONLY write to their
--   own folder — even if they figure out a sibling user's id, RLS
--   blocks the cross-folder write. Reads are open (public bucket).
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. profiles.avatar_url
--
-- Nullable so existing profiles aren't broken. The FE Sigil component
-- branches on (avatar_url ?? character.portrait ?? letter-orb).
-- ---------------------------------------------------------------------
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

COMMENT ON COLUMN public.profiles.avatar_url IS
  'Public URL of a user-uploaded avatar in the `avatars` bucket. Falls back to the favorite_character portrait when NULL.';


-- ---------------------------------------------------------------------
-- 2. Bucket creation
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------
-- 3. Public-read policy
--
-- Even though `public = true` short-circuits storage's auth check, we
-- pin an explicit SELECT policy for audit clarity and config-drift
-- protection.
-- ---------------------------------------------------------------------
DO $$
BEGIN
  CREATE POLICY "avatars_public_read"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'avatars');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;


-- ---------------------------------------------------------------------
-- 4. Authenticated self-write policies
--
-- Path layout enforced: `<user-id>/<anything>`. The first segment of
-- the storage path must equal the caller's auth.uid(). storage.objects
-- exposes the path as the `name` column, and we extract the first
-- segment via split_part.
--
-- Why three policies (INSERT/UPDATE/DELETE) instead of one ALL:
--   storage.objects RLS grammar requires per-verb policies for
--   USING/WITH CHECK to compose right. Same pattern as 0009.
-- ---------------------------------------------------------------------
DO $$
BEGIN
  CREATE POLICY "avatars_self_insert"
    ON storage.objects
    FOR INSERT
    TO authenticated
    WITH CHECK (
      bucket_id = 'avatars'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY "avatars_self_update"
    ON storage.objects
    FOR UPDATE
    TO authenticated
    USING (
      bucket_id = 'avatars'
      AND (storage.foldername(name))[1] = auth.uid()::text
    )
    WITH CHECK (
      bucket_id = 'avatars'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY "avatars_self_delete"
    ON storage.objects
    FOR DELETE
    TO authenticated
    USING (
      bucket_id = 'avatars'
      AND (storage.foldername(name))[1] = auth.uid()::text
    );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;


-- ---------------------------------------------------------------------
-- Verification:
--   SELECT column_name FROM information_schema.columns
--     WHERE table_schema = 'public' AND table_name = 'profiles'
--     AND column_name = 'avatar_url';
--   SELECT id, public FROM storage.buckets WHERE id = 'avatars';
--   SELECT polname FROM pg_policies WHERE tablename = 'objects'
--     AND polname LIKE 'avatars_%';
-- Expected: 1 column row + 1 bucket row + 4 policies.
-- ---------------------------------------------------------------------
