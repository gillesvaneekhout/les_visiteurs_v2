-- =====================================================================
-- Migration 0011: Corpus expansion (Wave 4d)
-- =====================================================================
--
-- WHAT
--   Replaces the inline corpus tuple inside `pick_ration_for_scope()`
--   that 0006 set up (41 quotes) with the full Wave 4d corpus
--   (96 quotes — 41 originaux + 55 promus depuis quote-candidates.ts).
--
--   The function shape is unchanged. Only the inline VALUES list has
--   grown. `infer_theme()` is left as-is from 0006 — it reads the same
--   `_grimoire_corpus` temp table that this version populates.
--
-- WHY
--   `lib/seed/quotes.ts` is the canonical TS-side corpus, but the daily
--   ration cron (`build_daily_rations`) lives in Postgres and needs its
--   own copy. Migrations 0006 + 0011 together encode the same tuple as
--   the TS source, by hand. There's a TODO in 0006's header to migrate
--   this duplication to a `quotes_meta` table — until then, every
--   corpus change requires a paired migration like this one.
--
-- WHEN to apply
--   After this migration is applied, `pick_ration_for_scope()` will
--   sample from 96 quotes instead of 41. The TS ration-builder (in
--   lib/server/ration-builder.ts) reads `lib/seed/quotes.ts` directly,
--   so it picks up the new corpus immediately on the next deploy. The
--   two paths can run in parallel during the rollout window — the
--   partial-unique index on `rations` makes the insert idempotent on
--   (date, scope).
--
-- IDEMPOTENCY
--   `CREATE OR REPLACE FUNCTION` is safe to re-run. The function body
--   creates a `_grimoire_corpus` temp table on demand; no permanent
--   schema changes.
-- =====================================================================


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
  -- Inline corpus seed. id, chr (speaker), film, tier. Updated by hand
  -- from lib/seed/quotes.ts whenever the corpus changes. ORDER BY
  -- random() shuffles each call.
  --
  -- Wave 4d (2026-04): grew from 41 to 96 quotes.
  CREATE TEMP TABLE IF NOT EXISTS _grimoire_corpus(
    id    TEXT PRIMARY KEY,
    chr   TEXT NOT NULL,
    film  TEXT NOT NULL,
    tier  TEXT NOT NULL
  ) ON COMMIT DROP;

  TRUNCATE _grimoire_corpus;
  INSERT INTO _grimoire_corpus(id, chr, film, tier) VALUES
    -- ── VISITEURS I (51) ──
    ('v1-q01', 'Godefroy',     'v1', 'S'),
    ('v1-q02', 'Jacquouille',  'v1', 'S'),
    ('v1-q03', 'Godefroy',     'v1', 'S'),
    ('v1-q04', 'Jacquouille',  'v1', 'S'),
    ('v1-q05', 'Godefroy',     'v1', 'A'),
    ('v1-q06', 'Jacquouille',  'v1', 'S'),
    ('v1-q07', 'Jacquouille',  'v1', 'S'),
    ('v1-q09', 'Jacquart',     'v1', 'S'),
    ('v1-q10', 'Jacquart',     'v1', 'A'),
    ('v1-q12', 'Godefroy',     'v1', 'A'),
    ('v1-q13', 'Godefroy',     'v1', 'S'),
    ('v1-q14', 'Godefroy',     'v1', 'S'),
    ('v1-q16', 'Godefroy',     'v1', 'S'),
    ('v1-q18', 'Jacquouille',  'v1', 'S'),
    ('v1-q23', 'Jacquouille',  'v1', 'A'),
    ('v1-q24', 'Jacquouille',  'v1', 'A'),
    ('v1-q26', 'Godefroy',     'v1', 'A'),
    ('v1-q27', 'Frenegonde',   'v1', 'A'),
    ('v1-q28', 'Béatrice',     'v1', 'B'),
    ('v1-q29', 'Godefroy',     'v1', 'A'),
    ('v1-q30', 'Jacquouille',  'v1', 'B'),
    ('v1-q31', 'Béatrice',     'v1', 'S'),
    ('v1-q32', 'Godefroy',     'v1', 'A'),
    ('v1-q33', 'Godefroy',     'v1', 'A'),
    ('v1-q34', 'Godefroy',     'v1', 'S'),
    ('v1-q35', 'Descendant',   'v1', 'A'),
    ('v1-q36', 'Jacquouille',  'v1', 'S'),
    ('v1-q37', 'Jacquouille',  'v1', 'A'),
    ('v1-q38', 'Dame Ginette', 'v1', 'B'),
    ('v1-q39', 'Godefroy',     'v1', 'A'),
    ('v1-q40', 'Frenegonde',   'v1', 'B'),
    ('v1-q41', 'Béatrice',     'v1', 'A'),
    ('v1-q42', 'Jacquouille',  'v1', 'A'),
    ('v1-q43', 'Dame Ginette', 'v1', 'A'),
    ('v1-q44', 'Dame Ginette', 'v1', 'A'),
    ('v1-q45', 'Dame Ginette', 'v1', 'S'),
    ('v1-q46', 'Godefroy',     'v1', 'S'),
    ('v1-q47', 'Jacquart',     'v1', 'S'),
    ('v1-q48', 'Godefroy',     'v1', 'A'),
    ('v1-q49', 'Jacquart',     'v1', 'B'),
    ('v1-q50', 'Descendant',   'v1', 'A'),
    ('v1-q51', 'Béatrice',     'v1', 'S'),
    ('v1-q52', 'Béatrice',     'v1', 'A'),
    ('v1-q53', 'Godefroy',     'v1', 'B'),
    ('v1-q54', 'Godefroy',     'v1', 'A'),
    ('v1-q55', 'Godefroy',     'v1', 'A'),
    ('v1-q56', 'Godefroy',     'v1', 'A'),
    ('v1-q57', 'Jacquouille',  'v1', 'A'),
    ('v1-q58', 'Dame Ginette', 'v1', 'B'),
    ('v1-q59', 'Jacquouille',  'v1', 'A'),
    ('v1-q60', 'Jacquouille',  'v1', 'B'),
    -- ── COULOIRS DU TEMPS (26) ──
    ('v2-q01', 'Jacquart',     'v2', 'A'),
    ('v2-q02', 'Jacquouille',  'v2', 'S'),
    ('v2-q04', 'Jacquouille',  'v2', 'S'),
    ('v2-q08', 'Jacquouille',  'v2', 'A'),
    ('v2-q11', 'Godefroy',     'v2', 'A'),
    ('v2-q13', 'Godefroy',     'v2', 'S'),
    ('v2-q15', 'Enfant',       'v2', 'A'),
    ('v2-q22', 'Jacquart',     'v2', 'S'),
    ('v2-q23', 'Jacquart',     'v2', 'S'),
    ('v2-q24', 'Godefroy',     'v2', 'A'),
    ('v2-q28', 'Jacquart',     'v2', 'S'),
    ('v2-q31', 'Godefroy',     'v2', 'S'),
    ('v2-q39', 'Jacquouille',  'v2', 'A'),
    ('v2-q44', 'Jacquart',     'v2', 'A'),
    ('v2-q49', 'Jacquouille',  'v2', 'B'),
    ('v2-q50', 'Godefroy',     'v2', 'A'),
    ('v2-q51', 'Godefroy',     'v2', 'A'),
    ('v2-q52', 'Godefroy',     'v2', 'S'),
    ('v2-q53', 'Jacquouille',  'v2', 'A'),
    ('v2-q54', 'Godefroy',     'v2', 'S'),
    ('v2-q55', 'Godefroy',     'v2', 'S'),
    ('v2-q56', 'Jacquart',     'v2', 'A'),
    ('v2-q57', 'Godefroy',     'v2', 'A'),
    ('v2-q58', 'Jacquart',     'v2', 'B'),
    ('v2-q59', 'Godefroy',     'v2', 'A'),
    ('v2-q60', 'Godefroy',     'v2', 'A'),
    -- ── LA RÉVOLUTION (19) ──
    ('v3-q01', 'Godefroy',     'v3', 'S'),
    ('v3-q02', 'Godefroy',     'v3', 'A'),
    ('v3-q03', 'Godefroy',     'v3', 'A'),
    ('v3-q05', 'Jacquouille',  'v3', 'S'),
    ('v3-q06', 'Jacquouille',  'v3', 'S'),
    ('v3-q08', 'Jacquouille',  'v3', 'A'),
    ('v3-q11', 'Descendant',   'v3', 'A'),
    ('v3-q15', 'Jacquouille',  'v3', 'A'),
    ('v3-q16', 'Jacquouille',  'v3', 'A'),
    ('v3-q17', 'Jacquouille',  'v3', 'B'),
    ('v3-q18', 'Descendant',   'v3', 'A'),
    ('v3-q19', 'Jacquouille',  'v3', 'A'),
    ('v3-q20', 'Jacquouille',  'v3', 'A'),
    ('v3-q21', 'Godefroy',     'v3', 'A'),
    ('v3-q22', 'Godefroy',     'v3', 'A'),
    ('v3-q23', 'Jacquouille',  'v3', 'A'),
    ('v3-q24', 'Jacquouille',  'v3', 'S'),
    ('v3-q25', 'Godefroy',     'v3', 'A'),
    ('v3-q26', 'Godefroy',     'v3', 'A');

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
  'Picks ~6 quote IDs for a given set of user_ids, balancing review vs new, ensuring an S-tier quote, and capping any speaker at 2 of 6. Wave 4d corpus = 96 quotes.';
