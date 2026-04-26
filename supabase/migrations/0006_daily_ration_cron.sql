-- =====================================================================
-- Migration 0006: Daily-ration cron job
-- =====================================================================
--
-- WHAT
--   Adds a pg_cron job that runs once a day at 04:00 UTC and pre-builds
--   the daily ration for every active compagnie + every active solo user.
--   The function is idempotent on (date, scope) thanks to the partial
--   unique indexes from migration 0003 — re-running it on the same day
--   is a no-op.
--
-- WHY pg_cron AND NOT A VERCEL CRON?
--   pg_cron lives in the DB, has direct access to RLS-bypassing SQL,
--   and is one trip. A Vercel cron would require a webhook + auth +
--   network round-trips. For a single daily 04:00 UTC firing, pg_cron
--   is simpler and cheaper.
--
-- ALGORITHM (mirrors lib/server/ration-builder.ts — keep them in sync!)
--   For each scope:
--     1. Compute the "seen with miss" pool (review-worthy).
--     2. Compute the "never seen" pool (new).
--     3. Pick 6 quotes balancing 60% review / 40% new.
--     4. Ensure ≥1 tier-S quote (the easy/canonical kind).
--     5. Cap any single speaker at 2 picks (ceil(6/3)).
--     6. Theme the cluster when it's coherent.
--   Insert into public.rations with ON CONFLICT DO NOTHING (the partial
--   unique index handles the (date, compagnie_id) and (date, user_id)
--   uniqueness).
--
-- FALLBACK
--   The /api/ration/today route ALSO calls the TS ration-builder if a
--   row is missing — so if pg_cron is paused or the project is on a
--   plan that disables it, the app still works. Cron is a warmer, not
--   the only path.
--
-- CORPUS DUPLICATION
--   We mirror a minimal {quote_id, speaker, film, tier} tuple for the
--   40 quotes from lib/seed/quotes.ts as a static seed inside the
--   build_daily_rations() function (a temp table). When the corpus
--   changes, BOTH the TS source and this migration must update. This is
--   ugly but acceptable while the corpus is small (≤40 quotes) and
--   stable. If the corpus grows beyond ~100 we should switch to a
--   `quotes` table in Postgres.
-- =====================================================================


-- ---------------------------------------------------------------------
-- pg_cron extension. Available on Supabase by default but not always
-- enabled for the project. Idempotent.
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_cron;


-- ---------------------------------------------------------------------
-- Helper: pick_ration_for_scope(p_user_ids UUID[]) → quote_ids TEXT[]
--
-- Encapsulates the pool-and-pick logic for ONE scope (a set of user IDs;
-- one element for solo, multiple for a compagnie). Returns 6 quote_ids
-- in a deterministic-per-date order (using random() seeded loosely by
-- current_date — good enough, not cryptographic).
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.pick_ration_for_scope(
  p_user_ids UUID[]
)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_picks TEXT[] := ARRAY[]::TEXT[];
  v_review TEXT[];
  v_new TEXT[];
  v_easy TEXT[];
  v_review_count INT;
  v_new_count INT;
  v_size CONSTANT INT := 6;
  v_review_target INT;
  v_new_target INT;
  v_speaker_cap CONSTANT INT := 2; -- ceil(6/3)
  v_chosen_speakers JSONB := '{}'::JSONB;
  v_quote RECORD;
BEGIN
  -- Inline corpus seed. id, chr (speaker), tier. Updated by hand from
  -- lib/seed/quotes.ts whenever the corpus changes. ORDER BY random()
  -- shuffles each time the function is called.
  CREATE TEMP TABLE IF NOT EXISTS _grimoire_corpus(
    id    TEXT PRIMARY KEY,
    chr   TEXT NOT NULL,
    film  TEXT NOT NULL,
    tier  TEXT NOT NULL
  ) ON COMMIT DROP;

  TRUNCATE _grimoire_corpus;
  INSERT INTO _grimoire_corpus(id, chr, film, tier) VALUES
    ('v1-q01', 'Godefroy',    'v1', 'S'),
    ('v1-q02', 'Jacquouille', 'v1', 'S'),
    ('v1-q03', 'Godefroy',    'v1', 'S'),
    ('v1-q04', 'Jacquouille', 'v1', 'S'),
    ('v1-q05', 'Godefroy',    'v1', 'A'),
    ('v1-q06', 'Jacquouille', 'v1', 'S'),
    ('v1-q07', 'Jacquouille', 'v1', 'S'),
    ('v1-q09', 'Jacquart',    'v1', 'S'),
    ('v1-q10', 'Jacquart',    'v1', 'A'),
    ('v1-q12', 'Godefroy',    'v1', 'A'),
    ('v1-q13', 'Godefroy',    'v1', 'S'),
    ('v1-q14', 'Godefroy',    'v1', 'S'),
    ('v1-q16', 'Godefroy',    'v1', 'S'),
    ('v1-q18', 'Jacquouille', 'v1', 'S'),
    ('v1-q23', 'Jacquouille', 'v1', 'A'),
    ('v1-q24', 'Jacquouille', 'v1', 'A'),
    ('v2-q01', 'Jacquart',    'v2', 'A'),
    ('v2-q02', 'Jacquouille', 'v2', 'S'),
    ('v2-q04', 'Jacquouille', 'v2', 'S'),
    ('v2-q08', 'Jacquouille', 'v2', 'A'),
    ('v2-q11', 'Godefroy',    'v2', 'A'),
    ('v2-q13', 'Godefroy',    'v2', 'S'),
    ('v2-q15', 'Enfant',      'v2', 'A'),
    ('v2-q22', 'Jacquart',    'v2', 'S'),
    ('v2-q23', 'Jacquart',    'v2', 'S'),
    ('v2-q24', 'Godefroy',    'v2', 'A'),
    ('v2-q28', 'Jacquart',    'v2', 'S'),
    ('v2-q31', 'Godefroy',    'v2', 'S'),
    ('v2-q39', 'Jacquouille', 'v2', 'A'),
    ('v2-q44', 'Jacquart',    'v2', 'A'),
    ('v2-q49', 'Jacquouille', 'v2', 'B'),
    ('v3-q01', 'Godefroy',    'v3', 'S'),
    ('v3-q02', 'Godefroy',    'v3', 'A'),
    ('v3-q03', 'Godefroy',    'v3', 'A'),
    ('v3-q05', 'Jacquouille', 'v3', 'S'),
    ('v3-q06', 'Jacquouille', 'v3', 'S'),
    ('v3-q08', 'Jacquouille', 'v3', 'A'),
    ('v3-q11', 'Descendant',  'v3', 'A'),
    ('v3-q15', 'Jacquouille', 'v3', 'A'),
    ('v3-q16', 'Jacquouille', 'v3', 'A'),
    ('v3-q17', 'Jacquouille', 'v3', 'B');

  -- Build the pools.
  --   review = quotes any member has SEEN with miss_count > 0
  --   new    = quotes NO member has ever seen
  WITH any_seen AS (
    SELECT m.quote_id, BOOL_OR(m.miss_count > 0) AS has_miss
    FROM   public.mastery AS m
    WHERE  m.user_id = ANY(p_user_ids)
    GROUP  BY m.quote_id
  )
  SELECT  ARRAY(SELECT id FROM _grimoire_corpus c
                JOIN any_seen s ON s.quote_id = c.id
                WHERE s.has_miss = TRUE
                ORDER BY random())
  INTO    v_review;

  SELECT  ARRAY(SELECT id FROM _grimoire_corpus c
                WHERE NOT EXISTS (
                  SELECT 1 FROM public.mastery AS m
                  WHERE m.user_id = ANY(p_user_ids)
                    AND m.quote_id = c.id
                )
                ORDER BY random())
  INTO    v_new;

  SELECT  ARRAY(SELECT id FROM _grimoire_corpus
                WHERE tier = 'S'
                ORDER BY random())
  INTO    v_easy;

  v_review_count := COALESCE(array_length(v_review, 1), 0);
  v_new_count    := COALESCE(array_length(v_new, 1), 0);

  -- Decide split. Bias review when both pools available; collapse to one
  -- pool if the other is empty.
  v_review_target := ROUND(v_size * 0.6);
  IF v_review_count = 0 THEN v_review_target := 0; END IF;
  IF v_new_count    = 0 THEN v_review_target := v_size; END IF;
  v_review_target := LEAST(v_review_target, v_review_count);
  v_new_target    := LEAST(v_size - v_review_target, v_new_count);

  -- Slice the shuffled pools.
  v_picks := COALESCE((SELECT array_agg(id) FROM unnest(v_review[1:v_review_target]) AS id), ARRAY[]::TEXT[])
          || COALESCE((SELECT array_agg(id) FROM unnest(v_new[1:v_new_target])    AS id), ARRAY[]::TEXT[]);

  -- Top up from corpus shuffle if pools couldn't fill.
  IF COALESCE(array_length(v_picks, 1), 0) < v_size THEN
    FOR v_quote IN
      SELECT id FROM _grimoire_corpus
      WHERE id <> ALL(v_picks)
      ORDER BY random()
    LOOP
      EXIT WHEN COALESCE(array_length(v_picks, 1), 0) >= v_size;
      v_picks := array_append(v_picks, v_quote.id);
    END LOOP;
  END IF;

  -- Easy guarantee: if no S-tier in picks, swap one in.
  IF NOT EXISTS (
    SELECT 1 FROM _grimoire_corpus
    WHERE id = ANY(v_picks) AND tier = 'S'
  ) AND COALESCE(array_length(v_easy, 1), 0) > 0 THEN
    -- Find first non-S pick and replace.
    FOR v_quote IN
      SELECT id FROM unnest(v_picks) AS id
    LOOP
      IF NOT EXISTS (
        SELECT 1 FROM _grimoire_corpus
        WHERE id = v_quote.id AND tier = 'S'
      ) THEN
        v_picks := array_replace(v_picks, v_quote.id, v_easy[1]);
        EXIT;
      END IF;
    END LOOP;
  END IF;

  -- Speaker spread (cap at 2 per character).
  -- Walk picks; for any character over cap, swap with a free one from
  -- the corpus that respects the cap.
  DECLARE
    v_speaker TEXT;
    v_count INT;
    v_replacement TEXT;
    v_picks_new TEXT[] := ARRAY[]::TEXT[];
  BEGIN
    FOR v_quote IN
      SELECT id FROM unnest(v_picks) AS id
    LOOP
      SELECT chr INTO v_speaker
      FROM   _grimoire_corpus
      WHERE  id = v_quote.id;

      v_count := COALESCE((v_chosen_speakers ->> v_speaker)::INT, 0);

      IF v_count >= v_speaker_cap THEN
        SELECT id INTO v_replacement
        FROM   _grimoire_corpus
        WHERE  id <> ALL(v_picks_new)
          AND  id <> ALL(v_picks)
          AND  COALESCE((v_chosen_speakers ->> chr)::INT, 0) < v_speaker_cap
        ORDER  BY random()
        LIMIT  1;

        IF v_replacement IS NOT NULL THEN
          v_picks_new := array_append(v_picks_new, v_replacement);
          SELECT chr INTO v_speaker FROM _grimoire_corpus WHERE id = v_replacement;
        ELSE
          -- No alternative — keep the over-cap pick rather than drop.
          v_picks_new := array_append(v_picks_new, v_quote.id);
        END IF;
      ELSE
        v_picks_new := array_append(v_picks_new, v_quote.id);
      END IF;

      v_chosen_speakers := jsonb_set(
        v_chosen_speakers,
        ARRAY[v_speaker],
        to_jsonb(COALESCE((v_chosen_speakers ->> v_speaker)::INT, 0) + 1)
      );
    END LOOP;
    v_picks := v_picks_new;
  END;

  -- Trim to size in case fallbacks ran long.
  IF COALESCE(array_length(v_picks, 1), 0) > v_size THEN
    v_picks := v_picks[1:v_size];
  END IF;

  RETURN v_picks;
END;
$$;

COMMENT ON FUNCTION public.pick_ration_for_scope IS
  'Picks ~6 quote IDs for a given set of user_ids, balancing review vs new, ensuring an S-tier quote, and capping any speaker at 2 of 6.';


-- ---------------------------------------------------------------------
-- Helper: infer_theme(p_quote_ids TEXT[]) → TEXT
--
-- Mirrors the JS inferTheme(): single-character or single-film cluster,
-- "Les répliques sacrées" if ≥75% S-tier, "Le sire et son écuyer" for
-- the Godefroy/Jacquouille duo, else NULL.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.infer_theme(
  p_quote_ids TEXT[]
)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_total INT;
  v_chars TEXT[];
  v_films TEXT[];
  v_s_count INT;
  v_god_jacq INT;
BEGIN
  v_total := COALESCE(array_length(p_quote_ids, 1), 0);
  IF v_total = 0 THEN RETURN NULL; END IF;

  SELECT  array_agg(DISTINCT chr) INTO v_chars
  FROM    _grimoire_corpus
  WHERE   id = ANY(p_quote_ids);

  SELECT  array_agg(DISTINCT film) INTO v_films
  FROM    _grimoire_corpus
  WHERE   id = ANY(p_quote_ids);

  IF array_length(v_chars, 1) = 1 THEN
    RETURN 'Tout ' || v_chars[1] || ', rien que ' || v_chars[1];
  END IF;

  IF array_length(v_films, 1) = 1 THEN
    RETURN CASE v_films[1]
      WHEN 'v1' THEN 'Le Premier Voyage'
      WHEN 'v2' THEN 'Les Couloirs du temps'
      WHEN 'v3' THEN 'La Révolution'
      ELSE NULL
    END;
  END IF;

  SELECT COUNT(*) INTO v_s_count
  FROM   _grimoire_corpus
  WHERE  id = ANY(p_quote_ids) AND tier = 'S';
  IF v_s_count::numeric / v_total >= 0.75 THEN
    RETURN 'Les répliques sacrées';
  END IF;

  SELECT COUNT(*) INTO v_god_jacq
  FROM   _grimoire_corpus
  WHERE  id = ANY(p_quote_ids) AND chr IN ('Godefroy', 'Jacquouille');
  IF v_god_jacq = v_total THEN
    RETURN 'Le sire et son écuyer';
  END IF;

  RETURN NULL;
END;
$$;

COMMENT ON FUNCTION public.infer_theme IS
  'Returns a French thematic label for a set of quote_ids, or NULL when no obvious cluster is detected.';


-- ---------------------------------------------------------------------
-- Driver: build_daily_rations()
--
-- Loops:
--   - every compagnie → insert a group ration for today (if missing)
--   - every solo user (not in any compagnie) → insert a solo ration
--
-- The unique partial indexes on rations make this idempotent.
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.build_daily_rations()
RETURNS TABLE(scope TEXT, scope_id TEXT, ration_id BIGINT, theme TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_today DATE := (now() AT TIME ZONE 'Europe/Paris')::DATE;
  v_row RECORD;
  v_user_ids UUID[];
  v_picks TEXT[];
  v_theme TEXT;
  v_inserted_id BIGINT;
BEGIN
  -- Compagnies.
  FOR v_row IN
    SELECT c.id AS compagnie_id
    FROM   public.compagnies AS c
  LOOP
    SELECT  array_agg(user_id)
    INTO    v_user_ids
    FROM    public.compagnie_members
    WHERE   compagnie_id = v_row.compagnie_id;

    IF v_user_ids IS NULL OR array_length(v_user_ids, 1) IS NULL THEN
      CONTINUE;
    END IF;

    v_picks := public.pick_ration_for_scope(v_user_ids);
    v_theme := public.infer_theme(v_picks);

    INSERT INTO public.rations(date, compagnie_id, user_id, quote_ids, theme)
    VALUES (v_today, v_row.compagnie_id, NULL, v_picks, v_theme)
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_inserted_id;

    -- Only emit a row when we actually inserted (NULL means partial-unique
    -- skipped a duplicate).
    IF v_inserted_id IS NOT NULL THEN
      scope    := 'compagnie';
      scope_id := v_row.compagnie_id::TEXT;
      ration_id := v_inserted_id;
      theme := v_theme;
      RETURN NEXT;
    END IF;
  END LOOP;

  -- Solo users (those who appear in profiles but not in any compagnie).
  FOR v_row IN
    SELECT  p.id AS user_id
    FROM    public.profiles AS p
    WHERE   NOT EXISTS (
              SELECT 1 FROM public.compagnie_members AS cm
              WHERE cm.user_id = p.id
            )
  LOOP
    v_user_ids := ARRAY[v_row.user_id];
    v_picks := public.pick_ration_for_scope(v_user_ids);
    v_theme := public.infer_theme(v_picks);

    INSERT INTO public.rations(date, compagnie_id, user_id, quote_ids, theme)
    VALUES (v_today, NULL, v_row.user_id, v_picks, v_theme)
    ON CONFLICT DO NOTHING
    RETURNING id INTO v_inserted_id;

    IF v_inserted_id IS NOT NULL THEN
      scope    := 'solo';
      scope_id := v_row.user_id::TEXT;
      ration_id := v_inserted_id;
      theme := v_theme;
      RETURN NEXT;
    END IF;
  END LOOP;

  RETURN;
END;
$$;

COMMENT ON FUNCTION public.build_daily_rations IS
  'Daily cron entrypoint: builds today’s rations for every compagnie and every solo user.';


-- ---------------------------------------------------------------------
-- pg_cron schedule.
--
-- 04:00 UTC daily. Idempotent unschedule/reschedule for replay safety.
-- ---------------------------------------------------------------------
DO $$
BEGIN
  -- Unschedule any prior version (safe if it doesn't exist).
  PERFORM cron.unschedule('build-daily-rations')
  WHERE EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'build-daily-rations');

  PERFORM cron.schedule(
    'build-daily-rations',
    '0 4 * * *',
    $cron$ SELECT public.build_daily_rations(); $cron$
  );
END;
$$;
