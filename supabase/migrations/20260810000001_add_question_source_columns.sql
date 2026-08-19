-- Add source provenance to the question bank.
--
-- The bulk import (scripts/data/questions.json) brings in ~1000 questions from
-- the seven DSA sheets. Each row records where its problem statement lives so
-- the UI can render a "View problem" link back to the original page.

ALTER TABLE public.questions
  ADD COLUMN source_slug text,
  ADD COLUMN source_url text,
  ADD COLUMN source_type text;

COMMENT ON COLUMN public.questions.source_slug IS 'Original problem slug on the source platform (e.g. two-sum).';
COMMENT ON COLUMN public.questions.source_url IS 'Canonical URL of the original problem statement.';
COMMENT ON COLUMN public.questions.source_type IS 'Source platform: leetcode | gfg | takeuforward | codingninjas | other | null.';

-- Expose the source columns through question_to_jsonb so the full-question
-- fetch (draw_question / get_question) can render a "View problem" link.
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
    'source_slug', q.source_slug,
    'source_url', q.source_url,
    'source_type', q.source_type,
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
