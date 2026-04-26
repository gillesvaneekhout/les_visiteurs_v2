-- =====================================================================
-- Migration 0008: Web Push subscriptions + ration / re-engagement cron
-- =====================================================================
--
-- WHAT
--   Three pieces of plumbing for Wave 4a (Web Push):
--
--   1. public.push_subscriptions
--        One row per (user_id, endpoint). The endpoint+keys+user_agent
--        come straight from the browser's PushManager.subscribe() call.
--        Self-only RLS — a user can only see/insert/update/delete their
--        own subscriptions.
--
--   2. trigger_push_jobs(p_url TEXT, p_secret TEXT) helper
--        Invokes the Next.js /api/push/trigger endpoint via pg_net so
--        the actual fan-out (read subs, call web-push, drop 410s) runs
--        in TypeScript-land where we already have the web-push library
--        and the VAPID private key in env.
--
--   3. pg_cron schedules
--        - push-ration-time:    runs every hour at HH:00 (Europe/Paris).
--          Hits /api/push/trigger?job=ration. The TS handler filters
--          to users whose ration_hour === now.hour and notifs_on=true.
--        - push-reengagement:   runs daily at 19:00 Europe/Paris.
--          Hits /api/push/trigger?job=reengagement. The TS handler
--          finds users with last_played_date < today-2 AND streak>0.
--
-- DESIGN TRADE-OFF — pg_cron + pg_net  vs  Supabase Edge Functions
-- ----------------------------------------------------------------------
--   We picked pg_cron + pg_net over a Supabase Edge Function for three
--   reasons:
--
--     (a) We already ship with pg_cron (used by 0006 for ration build).
--         Adding an edge function would mean a new deploy path, a new
--         Supabase CLI step, and another secret store. In Xavier legacy
--         mode that's a Manual Deployment Checklist item we'd rather
--         avoid.
--
--     (b) The actual web-push call needs the VAPID PRIVATE KEY which
--         lives in Vercel env (.env.local). Putting that key in Supabase
--         Edge Function secrets duplicates the secret. Roundtripping
--         pg_cron → pg_net → /api/push/trigger keeps the private key
--         exactly one place: the Next.js server.
--
--     (c) The fan-out logic (read subs, web-push send, handle 410s) is
--         already TypeScript in lib/server/push.ts — testable with
--         vitest. Re-implementing in Deno/edge would mean parallel code
--         paths.
--
--   The cost: a small HTTP roundtrip from Postgres → Vercel each cron
--   tick. Acceptable for a daily friend-group app. If the user count
--   grows past a few hundred we revisit.
--
-- IDEMPOTENCY
--   - CREATE TABLE IF NOT EXISTS for the table, CREATE POLICY IF NOT
--     EXISTS isn't supported pre-PG15 so we wrap the policy block in
--     a DO/EXCEPTION-handling pattern matching migration 0007.
--   - cron.unschedule before cron.schedule for both jobs.
-- =====================================================================


-- ---------------------------------------------------------------------
-- Extensions
--
-- pg_net is Supabase's hosted HTTP client extension. Idempotent.
-- pg_cron is already enabled by migration 0006 — repeated CREATE is
-- a no-op.
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;


-- ---------------------------------------------------------------------
-- Table: push_subscriptions
--
-- One row per (user_id, endpoint). The endpoint is the browser-issued
-- URL the push service uses to deliver to that specific device. keys
-- is the JSONB { p256dh, auth } used to encrypt the payload under VAPID.
-- user_agent is captured for debugging (which device subscribed?) and
-- never displayed.
--
-- last_used_at is bumped by /api/push/test and the cron fan-out so we
-- can spot stale subscriptions in monitoring.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.push_subscriptions (
  id            BIGSERIAL PRIMARY KEY,
  user_id       UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint      TEXT NOT NULL,
  keys          JSONB NOT NULL,
  user_agent    TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW(),
  last_used_at  TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, endpoint)
);

COMMENT ON TABLE public.push_subscriptions IS
  'Web Push (PWA) subscriptions. One row per (user_id, browser/device endpoint). Inserted by /api/push/subscribe; read by the cron fan-out in /api/push/trigger.';

-- Index for the fan-out path: "give me all subs for user X".
CREATE INDEX IF NOT EXISTS push_subscriptions_user_idx
  ON public.push_subscriptions(user_id);


-- ---------------------------------------------------------------------
-- RLS — self-only read/write
--
-- The push fan-out runs server-side via the service-role client (which
-- bypasses RLS), so we don't need a "service role can read all" policy
-- here. End-users only ever see their own rows. Insert/update/delete
-- are gated by user_id = auth.uid().
-- ---------------------------------------------------------------------
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  CREATE POLICY push_subscriptions_select_self ON public.push_subscriptions
    FOR SELECT USING (user_id = auth.uid());
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY push_subscriptions_insert_self ON public.push_subscriptions
    FOR INSERT WITH CHECK (user_id = auth.uid());
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY push_subscriptions_update_self ON public.push_subscriptions
    FOR UPDATE
    USING (user_id = auth.uid())
    WITH CHECK (user_id = auth.uid());
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;

DO $$
BEGIN
  CREATE POLICY push_subscriptions_delete_self ON public.push_subscriptions
    FOR DELETE USING (user_id = auth.uid());
EXCEPTION
  WHEN duplicate_object THEN NULL;
END;
$$;


-- ---------------------------------------------------------------------
-- App config — where /api/push/trigger lives + the shared cron secret
--
-- We stash both as DB settings (current_setting) so the cron jobs and
-- the helper function can read them without us hard-coding the URL in
-- the SQL. Operators run a one-time:
--
--   ALTER DATABASE postgres SET app.trigger_url      = 'https://grimoire.app';
--   ALTER DATABASE postgres SET app.trigger_secret   = '<long random>';
--
-- The same secret must also be set in Vercel env as PUSH_TRIGGER_SECRET
-- so /api/push/trigger can verify the call.
--
-- If the settings are not configured, the cron jobs no-op gracefully —
-- pg_net.http_post just returns an error which we discard. This means
-- the migration is safe to apply even before the secret is provisioned.
-- ---------------------------------------------------------------------


-- ---------------------------------------------------------------------
-- Helper: trigger_push_jobs(p_job TEXT)
--
-- Calls /api/push/trigger?job=<p_job> on the configured app URL with
-- the configured shared secret. Returns the request id from pg_net so
-- it's loggable.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trigger_push_jobs(
  p_job TEXT
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_url    TEXT;
  v_secret TEXT;
  v_req_id BIGINT;
BEGIN
  -- Both settings can be NULL on a fresh DB before ops sets them. We
  -- guard with a friendly NOTICE so the cron log shows "skipped — not
  -- configured" instead of a confusing pg_net error.
  v_url := current_setting('app.trigger_url', true);
  v_secret := current_setting('app.trigger_secret', true);

  IF v_url IS NULL OR v_url = '' THEN
    RAISE NOTICE 'trigger_push_jobs: app.trigger_url not configured; skipping job=%', p_job;
    RETURN NULL;
  END IF;

  IF v_secret IS NULL OR v_secret = '' THEN
    RAISE NOTICE 'trigger_push_jobs: app.trigger_secret not configured; skipping job=%', p_job;
    RETURN NULL;
  END IF;

  -- pg_net.http_post is async — it queues the request and returns an
  -- id. We don't block on the response; the API route logs its own
  -- outcome. If the call fails (network, 5xx) the next cron tick
  -- retries naturally because the work is idempotent (we never send
  -- the same notification twice in the same hour for ration; the J+2
  -- re-engagement is per-day-bucketed).
  SELECT net.http_post(
    url     := v_url || '/api/push/trigger?job=' || p_job,
    headers := jsonb_build_object(
                 'content-type', 'application/json',
                 'x-cron-secret', v_secret
               ),
    body    := jsonb_build_object('triggered_at', now()::text)
  ) INTO v_req_id;

  RETURN v_req_id;
END;
$$;

COMMENT ON FUNCTION public.trigger_push_jobs IS
  'Hits /api/push/trigger?job=<p_job> via pg_net. Reads app.trigger_url + app.trigger_secret from DB settings. Returns the pg_net request id, or NULL if config is missing.';


-- ---------------------------------------------------------------------
-- pg_cron schedules
--
-- Times are interpreted by pg_cron in UTC by default. We schedule the
-- ration push every hour at :00; the TS handler filters to users
-- whose ration_hour matches the CURRENT Europe/Paris hour. This keeps
-- the cron simple (one schedule, fires 24×) while honouring the
-- per-user setting at fire-time.
--
-- The re-engagement push runs once a day at 17:00 UTC = 19:00
-- Europe/Paris (close enough; DST shifts are not worth a separate
-- timezone-aware schedule for a friend-group app).
-- ---------------------------------------------------------------------
DO $$
BEGIN
  PERFORM cron.unschedule('push-ration-time')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'push-ration-time');

  PERFORM cron.schedule(
    'push-ration-time',
    '0 * * * *',
    $cron$ SELECT public.trigger_push_jobs('ration'); $cron$
  );
END;
$$;

DO $$
BEGIN
  PERFORM cron.unschedule('push-reengagement')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'push-reengagement');

  PERFORM cron.schedule(
    'push-reengagement',
    '0 17 * * *',
    $cron$ SELECT public.trigger_push_jobs('reengagement'); $cron$
  );
END;
$$;
