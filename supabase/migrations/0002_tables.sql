-- =====================================================================
-- Migration 0002: Tables (user state + social structure)
-- =====================================================================
--
-- WHAT
--   Creates 8 tables that hold all USER state for the Grimoire PWA:
--     1. profiles            — public profile data (mirror of auth.users)
--     2. mastery             — per-user/per-quote learning state
--     3. sessions            — completed daily ration runs
--     4. streaks             — cached streak counters for the HUD
--     5. compagnies          — small groups (≤5 friends)
--     6. compagnie_members   — many-to-many membership + role
--     7. feed_events         — banter feed inside a compagnie
--     8. rations             — daily quote sets (solo OR group)
--
-- WHAT IT DOES NOT CREATE
--   The QUOTE CORPUS (quotes, cloze_blanks). Those live as static
--   TypeScript files under lib/seed/quotes.ts — see project decision in
--   design_handoff_grimoire/README.md. The DB only holds USER state and
--   references quote IDs as plain TEXT (e.g. 'v1-q08').
--
-- ORDER MATTERS
--   compagnies must exist before compagnie_members / feed_events / rations
--   reference it.
-- =====================================================================


-- ---------------------------------------------------------------------
-- 1. profiles — public profile data
--
-- Why a separate table when auth.users exists?
--   auth.users is owned by Supabase Auth and we should NEVER reference
--   it directly from app code. profiles is our public mirror with the
--   columns the app actually needs (display_name, devise, etc.).
--
-- A row is auto-created by the handle_new_user() trigger (migration
-- 0005) when someone signs up via magic-link.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  -- Foreign key to Supabase Auth. ON DELETE CASCADE so deleting an auth
  -- user wipes their profile (and via FKs below, their mastery/sessions
  -- as well).
  id                 UUID         PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Required: shown in the HUD, leaderboards, feed events.
  display_name       TEXT         NOT NULL,

  -- Optional: their personal motto ("Diiiingueu !"). Free-text, French.
  devise             TEXT,

  -- Optional: which trilogy character they identify with. Stored as a
  -- key string (e.g. 'jacquouille') so the FE can map it to a portrait.
  -- Not enforced as an enum — the corpus characters live in TS and we
  -- want flexibility to add new ones without a migration.
  favorite_character TEXT,

  -- Voice preference for ambient SFX/quotes. Defaults to Jacquouille
  -- because he says "Diiiingueu" the loudest.
  voice_pref         TEXT         NOT NULL DEFAULT 'jacquouille',

  -- Whether to send the daily-ration push notification.
  notifs_on          BOOLEAN      NOT NULL DEFAULT TRUE,

  -- Hour of day (0-23, server-local UTC) when the user wants their
  -- daily ration. Inherited from compagnie when joining. 20 = 20:00 UTC.
  ration_hour        INT          NOT NULL DEFAULT 20,

  -- Toggled to TRUE the first time the user finishes onboarding so we
  -- don't prompt them again.
  has_onboarded      BOOLEAN      NOT NULL DEFAULT FALSE,

  created_at         TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  -- Sanity bounds on ration_hour.
  CONSTRAINT profiles_ration_hour_valid CHECK (ration_hour BETWEEN 0 AND 23)
);

COMMENT ON TABLE public.profiles IS
  'Public mirror of auth.users. Auto-populated on signup by the handle_new_user trigger.';


-- ---------------------------------------------------------------------
-- 2. mastery — per-user learning state for each quote
--
-- One row per (user, quote). Created lazily the first time a user
-- encounters a quote in a session. quote_id is TEXT — it references
-- IDs in lib/seed/quotes.ts (e.g. 'v1-q08'), NOT a foreign key to a
-- DB table (because no quotes table exists, by design).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.mastery (
  user_id        UUID         NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- TEXT to match the static-corpus ID format (e.g. 'v1-q08'). The app
  -- is responsible for ensuring the ID actually exists in the corpus
  -- before inserting — there's no FK enforcement.
  quote_id       TEXT         NOT NULL,

  -- 'seen' = they've encountered it; 'mastered' = they nailed it
  -- (≥3 correct over ≥2 days, no recent misses — see business rules in
  -- design README).
  state          TEXT         NOT NULL DEFAULT 'seen',
  correct_count  INT          NOT NULL DEFAULT 0,
  miss_count     INT          NOT NULL DEFAULT 0,
  last_seen_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  PRIMARY KEY (user_id, quote_id),
  CONSTRAINT mastery_state_valid CHECK (state IN ('seen', 'mastered'))
);

COMMENT ON TABLE public.mastery IS
  'Per-user mastery state per quote. Quote IDs reference the static corpus in lib/seed/quotes.ts — no FK exists.';


-- ---------------------------------------------------------------------
-- 5. compagnies — small groups (≤5 members)
--
-- Defined BEFORE rations / sessions / feed_events because those
-- reference it. compagnie_members is also referenced from RLS policies
-- on profiles, so it has to come before policies in 0004.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.compagnies (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT         NOT NULL,

  -- Heraldic glyph (single emoji/symbol) chosen by the leader.
  -- Free-text rather than enum so we can expand the palette without a
  -- migration.
  sigil        TEXT         NOT NULL,

  -- Hour of day (0-23 UTC) when the daily ration drops for the group.
  ration_hour  INT          NOT NULL DEFAULT 20,

  -- 5 uppercase letters, generated by generate_invite_code() (migration
  -- 0001) at INSERT time. UNIQUE so we can lookup-by-code for joining.
  invite_code  TEXT         NOT NULL UNIQUE,

  -- Who created the group. The handle_new_compagnie trigger (0005)
  -- adds them to compagnie_members with role='leader'.
  created_by   UUID         NOT NULL REFERENCES auth.users(id) ON DELETE SET NULL,

  created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT compagnies_ration_hour_valid CHECK (ration_hour BETWEEN 0 AND 23),
  -- Force the invite code shape: 5 uppercase A-Z letters. Belt-and-
  -- braces alongside generate_invite_code() — protects against bad
  -- direct INSERTs via the SQL editor.
  CONSTRAINT compagnies_invite_code_shape CHECK (invite_code ~ '^[A-Z]{5}$')
);

COMMENT ON TABLE public.compagnies IS
  'Small groups (≤5 members) — the social layer. The 5-member cap is enforced by a trigger on compagnie_members.';


-- ---------------------------------------------------------------------
-- 6. compagnie_members — group membership + role
--
-- The 5-member cap is enforced by enforce_compagnie_member_limit()
-- in migration 0005 (a BEFORE INSERT trigger). We don't enforce it as
-- a CHECK because CHECKs can't reference COUNT(*).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.compagnie_members (
  compagnie_id  UUID         NOT NULL REFERENCES public.compagnies(id) ON DELETE CASCADE,
  user_id       UUID         NOT NULL REFERENCES auth.users(id)        ON DELETE CASCADE,

  -- 'leader' = creator OR promoted member. Currently only the creator
  -- becomes leader (set by the handle_new_compagnie trigger). Multiple
  -- leaders are allowed by the schema but not yet by the UI.
  role          TEXT         NOT NULL DEFAULT 'member',

  joined_at     TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  PRIMARY KEY (compagnie_id, user_id),
  CONSTRAINT compagnie_members_role_valid CHECK (role IN ('leader', 'member'))
);

COMMENT ON TABLE public.compagnie_members IS
  'Many-to-many between users and compagnies. ≤5 rows per compagnie, enforced by trigger.';


-- ---------------------------------------------------------------------
-- 8. rations — daily quote set (solo OR group)
--
-- A "ration" is the bag of 5-6 quotes a user/group works on for one
-- day. Solo rations have compagnie_id IS NULL and a non-null user_id;
-- group rations have a non-null compagnie_id (and user_id IS NULL since
-- everyone in the group shares the same set).
--
-- The two flavors are mutually exclusive — see the CHECK below and the
-- two partial unique indexes in migration 0003.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rations (
  id            BIGSERIAL    PRIMARY KEY,
  date          DATE         NOT NULL,

  -- Group ration: set, user_id NULL.
  compagnie_id  UUID         REFERENCES public.compagnies(id) ON DELETE CASCADE,
  -- Solo ration: NULL compagnie_id, set user_id.
  user_id       UUID         REFERENCES auth.users(id)        ON DELETE CASCADE,

  -- 5-6 quote IDs (TEXT[] referencing static corpus). Order matters —
  -- the UI plays them in the array's order.
  quote_ids     TEXT[]       NOT NULL,

  -- Optional thematic label ("Les jurons du chevalier"). Set by the
  -- ration cron (Wave 1b) when it can detect a coherent cluster.
  theme         TEXT,

  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  -- Exactly one of {compagnie_id, user_id} must be set. Solo XOR group.
  CONSTRAINT rations_solo_xor_group CHECK (
    (compagnie_id IS NOT NULL AND user_id IS NULL)
    OR (compagnie_id IS NULL AND user_id IS NOT NULL)
  ),

  -- Sanity: 1-10 quotes per ration (we expect 5-6, but allow some slack
  -- for special "marathon" days).
  CONSTRAINT rations_quote_count_valid CHECK (
    array_length(quote_ids, 1) BETWEEN 1 AND 10
  )
);

COMMENT ON TABLE public.rations IS
  'Daily quote set. Solo OR group, never both — see CHECK constraint and partial unique indexes in 0003.';


-- ---------------------------------------------------------------------
-- 3. sessions — one completed run of a ration
--
-- Defined AFTER rations because of the FK. Tracks the user's score,
-- hearts left, and time spent. Used for streak computation and feed
-- events.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sessions (
  id             BIGSERIAL    PRIMARY KEY,
  user_id        UUID         NOT NULL REFERENCES auth.users(id)     ON DELETE CASCADE,
  ration_id      BIGINT       NOT NULL REFERENCES public.rations(id) ON DELETE CASCADE,

  correct_count  INT          NOT NULL DEFAULT 0,
  total_count    INT          NOT NULL DEFAULT 0,
  hearts_left    INT          NOT NULL DEFAULT 0,
  duration_ms    INT          NOT NULL DEFAULT 0,

  completed_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  -- A "completed session" for streak purposes is correct_count >= 4.
  -- We don't enforce that here — sessions can record any score; the
  -- streak update logic in the app/SQL function checks the threshold.
  CONSTRAINT sessions_counts_nonneg CHECK (
    correct_count >= 0 AND total_count >= 0 AND hearts_left >= 0 AND duration_ms >= 0
  )
);

COMMENT ON TABLE public.sessions IS
  'One row per completed ration attempt. correct_count >= 4 counts toward streaks (see business rules).';


-- ---------------------------------------------------------------------
-- 4. streaks — cached streak counters
--
-- Computed from sessions but cached here for fast HUD reads. Updated
-- by the app after each session insert. One row per user.
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.streaks (
  user_id            UUID  PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  current_streak     INT   NOT NULL DEFAULT 0,
  best_streak        INT   NOT NULL DEFAULT 0,
  last_played_date   DATE,
  -- "trous" = the consecutive-cloze game mode. Tracked separately from
  -- the calendar streak.
  best_trous_streak  INT   NOT NULL DEFAULT 0,

  CONSTRAINT streaks_nonneg CHECK (
    current_streak >= 0 AND best_streak >= 0 AND best_trous_streak >= 0
  )
);

COMMENT ON TABLE public.streaks IS
  'Cached streak counters per user. Updated by the app after sessions insert.';


-- ---------------------------------------------------------------------
-- 7. feed_events — banter feed inside a compagnie
--
-- Realtime stream of "X mastered Y", "X failed", "X duelled Y" events.
-- payload is JSONB because the shape varies per kind (see comment).
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.feed_events (
  id            BIGSERIAL    PRIMARY KEY,
  compagnie_id  UUID         NOT NULL REFERENCES public.compagnies(id) ON DELETE CASCADE,
  actor_id      UUID         NOT NULL REFERENCES auth.users(id)        ON DELETE CASCADE,

  -- Constrains the event types the FE has to know about. New kinds
  -- require a CHECK migration.
  kind          TEXT         NOT NULL,

  -- Shape varies per kind:
  --   'mastery' → { quote_id, score }
  --   'fail'    → { quote_id, miss_count }
  --   'rank'    → { from, to }
  --   'duel'    → { challenger_id, opponent_id, winner_id, score }
  --   'ration'  → { ration_id, theme }
  payload       JSONB        NOT NULL,

  created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),

  CONSTRAINT feed_events_kind_valid CHECK (
    kind IN ('mastery', 'fail', 'rank', 'duel', 'ration')
  )
);

COMMENT ON TABLE public.feed_events IS
  'Banter feed within a compagnie. Subscribed via Supabase Realtime by the FE.';
