-- Sheet exploration: metadata + read-only RPCs for the /sheets experience.
--
-- The question bank stays the single source of truth. This migration is
-- additive and non-destructive:
--
--   * question_sheets gains  slug / description / category  so the explore
--     pages can render real cards and stable route URLs (nothing is
--     hardcoded in the app).
--   * question_sheet_members gains  position  so a sheet's questions can be
--     shown in a stable order.
--   * Three read-only, SECURITY INVOKER functions back the landing and detail
--     pages: list_sheets, get_sheet, list_sheet_questions. Progress is
--     computed on the fly from solved_questions via an optional _user_id —
--     never stored on the sheet.
--   * The 7 hand-curated soft-skill questions are detached from their old
--     placeholder membership in "Top Interview 150" (they already belong to
--     the HR / Behavioral / Interview sheets).

-- --- Columns ----------------------------------------------------------------

ALTER TABLE public.question_sheets
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS description text,
  ADD COLUMN IF NOT EXISTS category text;

ALTER TABLE public.question_sheet_members
  ADD COLUMN IF NOT EXISTS position integer;

COMMENT ON COLUMN public.question_sheets.slug IS 'URL-safe identifier, derived from the sheet name.';
COMMENT ON COLUMN public.question_sheets.description IS 'Short editorial blurb shown on explore cards.';
COMMENT ON COLUMN public.question_sheets.category IS 'Explore grouping: DSA | HR | Behavioral | Technical Interview | System Design | Company-specific.';
COMMENT ON COLUMN public.question_sheet_members.position IS 'Stable 1-based position of the question within its sheet (fallback order: title).';

-- --- Backfill ---------------------------------------------------------------

-- Stable URL slugs derived from the (unique) names. The POSIX [[:alnum:]]
-- class is used instead of a literal [a-z] range because the database collates
-- with ICU, where range classes behave unpredictably.
UPDATE public.question_sheets SET slug = lower(regexp_replace(name, '[^[:alnum:]]+', '-', 'g'));

-- Category = the dominant question type among a sheet's members.
UPDATE public.question_sheets s SET category = sub.category
FROM (
  SELECT
    m.sheet_id,
    CASE mode() WITHIN GROUP (ORDER BY q.type)
      WHEN 'Interview' THEN 'Technical Interview'
      ELSE mode() WITHIN GROUP (ORDER BY q.type)
    END AS category
  FROM public.question_sheet_members m
  JOIN public.questions q ON q.id = m.question_id
  GROUP BY m.sheet_id
) sub
WHERE sub.sheet_id = s.id;

-- Editorial descriptions (one-time data backfill; the app never hardcodes names).
UPDATE public.question_sheets s SET description = v.description
FROM (VALUES
  ('NeetCode 150', 'The 150 problems from NeetCode.io, ordered by the site''s algorithm track — the most widely recommended coding prep list.'),
  ('Blind 75', 'The classic Blind 75 — the highest-yield DSA questions across the topics that matter most in interviews.'),
  ('Striver A2Z', 'Striver''s A2Z DSA Course & Sheet — a complete topic-by-topic roadmap from the basics up to advanced problems.'),
  ('Striver SDE', 'Striver''s SDE Sheet — the celebrated sprint used to crack top product-company interviews.'),
  ('Love Babbar 450', 'The famous 450-question DSA checklist covering every major data structure and algorithm topic.'),
  ('Grind 169', 'Grind 169 — the extended Grind 75, sorted in recommended study order with rising difficulty.'),
  ('Top Interview 150', 'LeetCode''s Top Interview 150 — the canonical mix of DSA and core interview patterns.'),
  ('HR', 'Common human-resources questions — motivation, expectations, salary and career direction.'),
  ('Behavioral', 'Behavioral and STAR-style questions — conflict, failure, leadership, teamwork and communication.'),
  ('Interview', 'Whiteboard-style and system-design questions — architect a service and explain your reasoning.')
) AS v(name, description)
WHERE s.name = v.name;

-- Deterministic in-sheet ordering (title fallback until real order data exists).
WITH ranked AS (
  SELECT
    m.question_id,
    m.sheet_id,
    row_number() OVER (PARTITION BY m.sheet_id ORDER BY q.title) AS pos
  FROM public.question_sheet_members m
  JOIN public.questions q ON q.id = m.question_id
)
UPDATE public.question_sheet_members m SET position = r.pos
FROM ranked r
WHERE m.question_id = r.question_id AND m.sheet_id = r.sheet_id;

-- Detach the hand-curated soft-skill questions from their placeholder sheet.
DELETE FROM public.question_sheet_members
WHERE sheet_id = (SELECT id FROM public.question_sheets WHERE name = 'Top Interview 150')
  AND question_id IN (
    'tell-me-about-yourself', 'why-leaving',
    'conflict-teammate', 'failure-story',
    'system-design-url', 'explain-complexity', 'debug-production'
  );

-- --- Indexes ----------------------------------------------------------------

CREATE UNIQUE INDEX IF NOT EXISTS question_sheets_slug_key
  ON public.question_sheets (slug) WHERE slug IS NOT NULL;

-- --- Read helpers -----------------------------------------------------------

-- Explore cards: one row per sheet with its active question/topic counts and,
-- when signed in, the caller's solved count for that sheet.
CREATE OR REPLACE FUNCTION public.list_sheets(_user_id uuid DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  name text,
  slug text,
  description text,
  category text,
  question_count bigint,
  topic_count bigint,
  solved_count bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    s.id,
    s.name,
    s.slug,
    s.description,
    s.category,
    count(DISTINCT m.question_id),
    count(DISTINCT t.id),
    count(DISTINCT CASE WHEN sq.user_id = _user_id THEN m.question_id END)
  FROM public.question_sheets s
  LEFT JOIN public.question_sheet_members m ON m.sheet_id = s.id
  LEFT JOIN public.questions q ON q.id = m.question_id AND q.is_active
  LEFT JOIN public.question_topics qt ON qt.question_id = m.question_id
  LEFT JOIN public.topics t ON t.id = qt.topic_id
  LEFT JOIN public.solved_questions sq ON sq.question_id = m.question_id AND sq.user_id = _user_id
  GROUP BY s.id, s.name, s.slug, s.description, s.category
  ORDER BY count(DISTINCT m.question_id) DESC, s.name;
$$;

-- Full sheet view for the detail page: metadata, counts, per-topic breakdown
-- (each with its own solved count), serialised as jsonb in one round trip.
CREATE OR REPLACE FUNCTION public.get_sheet(_slug text, _user_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', s.id,
    'name', s.name,
    'slug', s.slug,
    'description', s.description,
    'category', s.category,
    'question_count', (
      SELECT count(*) FROM public.question_sheet_members m
      JOIN public.questions q ON q.id = m.question_id AND q.is_active
      WHERE m.sheet_id = s.id
    ),
    'topic_count', (
      SELECT count(DISTINCT t.id) FROM public.question_sheet_members m
      JOIN public.question_topics qt ON qt.question_id = m.question_id
      JOIN public.topics t ON t.id = qt.topic_id
      WHERE m.sheet_id = s.id
    ),
    'solved_count', (
      SELECT count(*) FROM public.question_sheet_members m
      JOIN public.solved_questions sq ON sq.question_id = m.question_id AND sq.user_id = _user_id
      WHERE m.sheet_id = s.id
    ),
    'topics', COALESCE((
      SELECT jsonb_agg(
          jsonb_build_object('name', topic_rows.name, 'question_count', topic_rows.cnt, 'solved_count', topic_rows.solved_cnt)
          ORDER BY topic_rows.cnt DESC, topic_rows.name
        )
      FROM (
        SELECT
          t.name AS name,
          count(DISTINCT m.question_id) AS cnt,
          count(DISTINCT CASE WHEN sq.user_id = _user_id THEN m.question_id END) AS solved_cnt
        FROM public.question_sheet_members m
        JOIN public.question_topics qt ON qt.question_id = m.question_id
        JOIN public.topics t ON t.id = qt.topic_id
        LEFT JOIN public.solved_questions sq ON sq.question_id = m.question_id AND sq.user_id = _user_id
        WHERE m.sheet_id = s.id
        GROUP BY t.name
      ) topic_rows
    ), '[]'::jsonb)
  )
  FROM public.question_sheets s
  WHERE s.slug = _slug;
$$;

-- Paged, filterable question rows for a sheet. Filters run in the database;
-- every returned row carries the filtered total so the client can paginate.
CREATE OR REPLACE FUNCTION public.list_sheet_questions(
  _slug text,
  _search text DEFAULT NULL,
  _difficulties text[] DEFAULT ARRAY[]::text[],
  _topics text[] DEFAULT ARRAY[]::text[],
  _solved boolean DEFAULT NULL,
  _user_id uuid DEFAULT NULL,
  _limit integer DEFAULT 25,
  _offset integer DEFAULT 0
)
RETURNS TABLE (
  pos bigint,
  id text,
  title text,
  difficulty text,
  topics text[],
  solved boolean,
  total bigint
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH base AS (
    SELECT
      m.question_id AS id,
      q.title,
      q.difficulty,
      m.position,
      COALESCE(array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL), ARRAY[]::text[]) AS topics,
      EXISTS (
        SELECT 1 FROM public.solved_questions sq
        WHERE sq.question_id = m.question_id AND sq.user_id = _user_id
      ) AS solved
    FROM public.question_sheet_members m
    JOIN public.questions q ON q.id = m.question_id AND q.is_active
    JOIN public.question_sheets s ON s.id = m.sheet_id
    LEFT JOIN public.question_topics qt ON qt.question_id = m.question_id
    LEFT JOIN public.topics t ON t.id = qt.topic_id
    WHERE s.slug = _slug
    GROUP BY m.question_id, q.title, q.difficulty, m.position
  ),
  filtered AS (
    SELECT *
    FROM base
    WHERE
      (_search IS NULL OR _search = '' OR base.title ILIKE '%' || _search || '%')
      AND (cardinality(_difficulties) = 0 OR base.difficulty = ANY(_difficulties))
      AND (cardinality(_topics) = 0 OR base.topics && _topics)
      AND (_solved IS NULL OR base.solved = _solved)
  )
  SELECT
    f.position AS pos,
    f.id,
    f.title,
    f.difficulty,
    f.topics,
    f.solved,
    count(*) OVER () AS total
  FROM filtered f
  ORDER BY f.position NULLS LAST, f.title
  LIMIT _limit OFFSET _offset;
$$;

-- --- Access control ---------------------------------------------------------

REVOKE ALL ON FUNCTION public.list_sheets(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_sheet(text, uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.list_sheets(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_sheet(text, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_sheets(uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_sheet(text, uuid) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_sheet_questions(text, text, text[], text[], boolean, uuid, integer, integer) TO service_role;
