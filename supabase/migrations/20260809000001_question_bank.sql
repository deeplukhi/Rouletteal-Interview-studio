-- Question bank: a read-only catalog of interview questions.
--
-- The question pool moves out of the frontend bundle (src/data/questions.ts)
-- into Supabase. User-specific data (solves, notes, sessions, recordings) keeps
-- living in its own tables and references questions.question_id — nothing user
-- scoped is stored here.
--
-- M2M relationships are used where a question genuinely belongs to many
-- values: topics and sheets. Companies are a simple text[] with a GIN index
-- (a company tag on a question is denormalised but read-only, so a join table
-- buys nothing here).

CREATE TABLE public.questions (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text,
  type text NOT NULL,
  difficulty text NOT NULL,
  prompt text NOT NULL,
  examples jsonb NOT NULL DEFAULT '[]'::jsonb,
  constraints jsonb NOT NULL DEFAULT '[]'::jsonb,
  starter text NOT NULL DEFAULT '',
  expected text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT '{}',
  companies text[] NOT NULL DEFAULT '{}',
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.topics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.question_topics (
  question_id text NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  topic_id uuid NOT NULL REFERENCES public.topics(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, topic_id)
);

CREATE TABLE public.question_sheets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.question_sheet_members (
  question_id text NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  sheet_id uuid NOT NULL REFERENCES public.question_sheets(id) ON DELETE CASCADE,
  PRIMARY KEY (question_id, sheet_id)
);

-- Frequently-used filter indexes.
CREATE INDEX questions_type_idx ON public.questions (type);
CREATE INDEX questions_difficulty_idx ON public.questions (difficulty);
CREATE INDEX questions_companies_gin ON public.questions USING gin (companies);
CREATE INDEX questions_is_active_idx ON public.questions (is_active) WHERE is_active;
CREATE INDEX question_topics_topic_question_idx ON public.question_topics (topic_id, question_id);
CREATE INDEX question_sheet_members_sheet_question_idx
  ON public.question_sheet_members (sheet_id, question_id);

CREATE TRIGGER questions_updated_at
  BEFORE UPDATE ON public.questions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- --- Access control ----------------------------------------------------------
-- The bank is public read-only data. Only active questions are exposed through
-- the Data API; inactive ones remain queryable by admins (service role).
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_sheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_sheet_members ENABLE ROW LEVEL SECURITY;

CREATE POLICY "questions readable by all" ON public.questions
  FOR SELECT TO anon, authenticated USING (is_active);
CREATE POLICY "topics readable by all" ON public.topics
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "question_topics readable by all" ON public.question_topics
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "question_sheets readable by all" ON public.question_sheets
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "question_sheet_members readable by all" ON public.question_sheet_members
  FOR SELECT TO anon, authenticated USING (true);

GRANT SELECT ON public.questions TO anon, authenticated;
GRANT SELECT ON public.topics TO anon, authenticated;
GRANT SELECT ON public.question_topics TO anon, authenticated;
GRANT SELECT ON public.question_sheets TO anon, authenticated;
GRANT SELECT ON public.question_sheet_members TO anon, authenticated;
GRANT ALL ON public.questions TO service_role;
GRANT ALL ON public.topics TO service_role;
GRANT ALL ON public.question_topics TO service_role;
GRANT ALL ON public.question_sheets TO service_role;
GRANT ALL ON public.question_sheet_members TO service_role;

-- --- Read helpers -------------------------------------------------------------

-- Shared predicate: an active question that matches the active filter
-- selections. Empty arrays mean "no constraint". Companies use overlap (a
-- question matches when it carries at least one selected company).
CREATE OR REPLACE FUNCTION public.question_matches_filter(
  q public.questions,
  _categories text[] DEFAULT ARRAY[]::text[],
  _sheets text[] DEFAULT ARRAY[]::text[],
  _topics text[] DEFAULT ARRAY[]::text[],
  _companies text[] DEFAULT ARRAY[]::text[],
  _difficulties text[] DEFAULT ARRAY[]::text[]
)
RETURNS boolean
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT
    q.is_active
    AND (cardinality(_categories) = 0 OR q.type = ANY(_categories))
    AND (cardinality(_difficulties) = 0 OR q.difficulty = ANY(_difficulties))
    AND (cardinality(_companies) = 0 OR q.companies && _companies)
    AND (
      cardinality(_sheets) = 0 OR EXISTS (
        SELECT 1
        FROM public.question_sheet_members m
        JOIN public.question_sheets s ON s.id = m.sheet_id
        WHERE m.question_id = q.id AND s.name = ANY(_sheets)
      )
    )
    AND (
      cardinality(_topics) = 0 OR EXISTS (
        SELECT 1
        FROM public.question_topics m
        JOIN public.topics t ON t.id = m.topic_id
        WHERE m.question_id = q.id AND t.name = ANY(_topics)
      )
    );
$$;

-- Serialise a question row plus its denormalised topic/sheet names as jsonb —
-- the exact shape the client maps back to its Question type.
CREATE OR REPLACE FUNCTION public.question_to_jsonb(q public.questions)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'id', q.id,
    'title', q.title,
    'description', q.description,
    'type', q.type,
    'difficulty', q.difficulty,
    'prompt', q.prompt,
    'examples', q.examples,
    'constraints', q.constraints,
    'starter', q.starter,
    'expected', q.expected,
    'tags', q.tags,
    'companies', q.companies,
    'is_active', q.is_active,
    'created_at', q.created_at,
    'updated_at', q.updated_at,
    'topics', COALESCE(
      (SELECT jsonb_agg(t.name ORDER BY t.name)
       FROM public.question_topics qt
       JOIN public.topics t ON t.id = qt.topic_id
       WHERE qt.question_id = q.id),
      '[]'::jsonb
    ),
    'sheets', COALESCE(
      (SELECT jsonb_agg(s.name ORDER BY s.name)
       FROM public.question_sheet_members m
       JOIN public.question_sheets s ON s.id = m.sheet_id
       WHERE m.question_id = q.id),
      '[]'::jsonb
    )
  );
$$;

-- Random active question matching the filters (the roulette draw). Filtering
-- and random selection happen entirely in the database.
CREATE OR REPLACE FUNCTION public.draw_question(
  _categories text[] DEFAULT ARRAY[]::text[],
  _sheets text[] DEFAULT ARRAY[]::text[],
  _topics text[] DEFAULT ARRAY[]::text[],
  _companies text[] DEFAULT ARRAY[]::text[],
  _difficulties text[] DEFAULT ARRAY[]::text[]
)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT public.question_to_jsonb(q)
  FROM public.questions q
  WHERE public.question_matches_filter(q, _categories, _sheets, _topics, _companies, _difficulties)
  ORDER BY random()
  LIMIT 1;
$$;

-- Number of active questions matching the filters.
CREATE OR REPLACE FUNCTION public.count_matching_questions(
  _categories text[] DEFAULT ARRAY[]::text[],
  _sheets text[] DEFAULT ARRAY[]::text[],
  _topics text[] DEFAULT ARRAY[]::text[],
  _companies text[] DEFAULT ARRAY[]::text[],
  _difficulties text[] DEFAULT ARRAY[]::text[]
)
RETURNS bigint
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT count(*)
  FROM public.questions q
  WHERE public.question_matches_filter(q, _categories, _sheets, _topics, _companies, _difficulties);
$$;

-- Lightweight question cards used for the roulette animation deck and the
-- library/notes listings. When _ids is provided the active-status filter is
-- skipped so historical references (solved/notes/favorites) always resolve.
CREATE OR REPLACE FUNCTION public.list_question_cards(
  _categories text[] DEFAULT ARRAY[]::text[],
  _sheets text[] DEFAULT ARRAY[]::text[],
  _topics text[] DEFAULT ARRAY[]::text[],
  _companies text[] DEFAULT ARRAY[]::text[],
  _difficulties text[] DEFAULT ARRAY[]::text[],
  _ids text[] DEFAULT NULL,
  _limit integer DEFAULT 40,
  _offset integer DEFAULT 0,
  _random boolean DEFAULT true
)
RETURNS TABLE (
  id text,
  title text,
  type text,
  difficulty text,
  topics text[],
  companies text[],
  sheets text[]
)
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT
    q.id,
    q.title,
    q.type,
    q.difficulty,
    COALESCE(array_agg(DISTINCT t.name) FILTER (WHERE t.name IS NOT NULL), ARRAY[]::text[]) AS topics,
    q.companies,
    COALESCE(array_agg(DISTINCT s.name) FILTER (WHERE s.name IS NOT NULL), ARRAY[]::text[]) AS sheets
  FROM public.questions q
  LEFT JOIN public.question_topics qt ON qt.question_id = q.id
  LEFT JOIN public.topics t ON t.id = qt.topic_id
  LEFT JOIN public.question_sheet_members m ON m.question_id = q.id
  LEFT JOIN public.question_sheets s ON s.id = m.sheet_id
  WHERE
    (_ids IS NOT NULL AND q.id = ANY(_ids))
    OR
    (_ids IS NULL AND public.question_matches_filter(q, _categories, _sheets, _topics, _companies, _difficulties))
  GROUP BY q.id, q.title, q.type, q.difficulty, q.companies
  ORDER BY CASE WHEN _random THEN random() END, q.created_at, q.id
  LIMIT _limit OFFSET _offset;
$$;

-- Fetch a single full question by id (deep links such as /?q=<id>).
CREATE OR REPLACE FUNCTION public.get_question(_id text)
RETURNS jsonb
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT public.question_to_jsonb(q)
  FROM public.questions q
  WHERE q.id = _id AND q.is_active;
$$;

REVOKE ALL ON FUNCTION public.question_matches_filter(public.questions, text[], text[], text[], text[], text[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.question_to_jsonb(public.questions) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.draw_question(text[], text[], text[], text[], text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.count_matching_questions(text[], text[], text[], text[], text[]) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.list_question_cards(text[], text[], text[], text[], text[], text[], integer, integer, boolean) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_question(text) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.question_matches_filter(public.questions, text[], text[], text[], text[], text[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.question_to_jsonb(public.questions) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.draw_question(text[], text[], text[], text[], text[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.count_matching_questions(text[], text[], text[], text[], text[]) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_question_cards(text[], text[], text[], text[], text[], text[], integer, integer, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_question(text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.draw_question(text[], text[], text[], text[], text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.count_matching_questions(text[], text[], text[], text[], text[]) TO service_role;
GRANT EXECUTE ON FUNCTION public.list_question_cards(text[], text[], text[], text[], text[], text[], integer, integer, boolean) TO service_role;
GRANT EXECUTE ON FUNCTION public.get_question(text) TO service_role;
