-- =====================================================================
-- Migration 0009: Storage bucket `quote-audio` (Wave 4c — audio clips)
-- =====================================================================
--
-- WHAT
--   Creates the `quote-audio` Supabase Storage bucket where the trimmed
--   1-3s film clips per quote will live. The frontend pulls each clip on
--   demand at `https://<project>.supabase.co/storage/v1/object/public/
--   quote-audio/{quote_id}.mp3`.
--
--   Two pieces:
--     1. Insert a row into storage.buckets with `public = true` so the
--        files are readable by an anonymous <audio src="..."> tag.
--     2. Storage policies on storage.objects, scoped to bucket_id =
--        'quote-audio':
--           - PUBLIC SELECT (anyone, including signed-out browsers, can
--             stream a clip — required for the PWA player).
--           - INSERT/UPDATE/DELETE only by the service role. The upload
--             script (scripts/upload-audio.mjs) authenticates with
--             SUPABASE_SERVICE_ROLE_KEY, which bypasses RLS naturally,
--             but we still pin policies so the surface is auditable.
--
-- WHY THIS MIGRATION EXISTS (separate from 0001-0008)
--   Wave 1a's schema covered everything the gameplay needs. Audio is a
--   Phase 4 polish layer — it slots in only once we have actual mp3 files
--   to upload, and we want the bucket creation reproducible (so a fresh
--   environment can be bootstrapped with `npm run db:apply` end-to-end).
--
-- WHY public-read
--   Quote clips are 1-3s, low-bandwidth, and we want them to autoplay
--   inside the session UI without a signed-URL round trip. Privacy is
--   not a concern (these are excerpts of public film dialogue we're
--   only loading inside our own app for ≤5 trip friends).
--
-- IDEMPOTENCY
--   - INSERT uses ON CONFLICT (id) DO NOTHING so re-running is a no-op.
--   - Each policy is wrapped in a DO block that catches "already exists"
--     so the migration plays well with the existing apply-migrations.mjs
--     idempotency rules.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. Create the bucket
--
-- The id and name are both 'quote-audio'; Supabase treats them
-- separately but in practice we keep them aligned. `public = true`
-- means objects in this bucket are streamable via the public URL
-- pattern without auth.
-- ---------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES ('quote-audio', 'quote-audio', true)
ON CONFLICT (id) DO NOTHING;


-- ---------------------------------------------------------------------
-- 2. Public read policy (anyone can SELECT)
--
-- Even though the bucket is `public = true`, Supabase Storage still
-- evaluates RLS on storage.objects. Without this policy, the public
-- URL still returns the bytes (the public flag short-circuits some
-- checks), but pinning an explicit policy is the documented best
-- practice — it survives bucket-level config drift.
-- ---------------------------------------------------------------------
DO $$
BEGIN
  CREATE POLICY "quote_audio_public_read"
    ON storage.objects
    FOR SELECT
    TO public
    USING (bucket_id = 'quote-audio');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;


-- ---------------------------------------------------------------------
-- 3. Service-role write policies
--
-- Only the service role (which bypasses RLS anyway) writes to this
-- bucket. We declare these for clarity + audit, NOT to grant new
-- access — service role can already do anything. Anyone using the
-- anon key from the browser still cannot write here (no policy
-- matches their JWT role).
--
-- Why three policies (INSERT/UPDATE/DELETE) instead of one ALL:
--   storage.objects' grammar wants `FOR <verb>` per policy. Splitting
--   keeps the role intent explicit and matches the pattern Supabase
--   uses in their own examples.
-- ---------------------------------------------------------------------
DO $$
BEGIN
  CREATE POLICY "quote_audio_service_insert"
    ON storage.objects
    FOR INSERT
    TO service_role
    WITH CHECK (bucket_id = 'quote-audio');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY "quote_audio_service_update"
    ON storage.objects
    FOR UPDATE
    TO service_role
    USING (bucket_id = 'quote-audio')
    WITH CHECK (bucket_id = 'quote-audio');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY "quote_audio_service_delete"
    ON storage.objects
    FOR DELETE
    TO service_role
    USING (bucket_id = 'quote-audio');
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;


-- ---------------------------------------------------------------------
-- Verification (run by hand if you want to sanity-check the bucket):
--
--   SELECT id, name, public FROM storage.buckets WHERE id = 'quote-audio';
--   SELECT polname FROM pg_policies WHERE tablename = 'objects'
--     AND polname LIKE 'quote_audio_%';
--
-- Expected: one row in storage.buckets, four policies in pg_policies
-- (read + insert + update + delete).
-- ---------------------------------------------------------------------
