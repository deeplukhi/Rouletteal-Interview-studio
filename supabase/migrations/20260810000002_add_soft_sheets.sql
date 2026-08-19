-- Add the curated HR / behavioral / interview sheets.
--
-- The bulk import creates the three new sheet rows on demand, but the 7
-- hand-curated questions seeded in 20260809000002 also belong to these sheets
-- (they were previously only tagged to "Top Interview 150" as a placeholder).
-- This migration is additive: it registers the sheets and re-tags those
-- questions without touching their rich prompts.

INSERT INTO public.question_sheets (name) VALUES
  ('HR'), ('Behavioral'), ('Interview')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'tell-me-about-yourself', id FROM public.question_sheets WHERE name = 'HR'
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'why-leaving', id FROM public.question_sheets WHERE name = 'HR'
ON CONFLICT DO NOTHING;

INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'conflict-teammate', id FROM public.question_sheets WHERE name = 'Behavioral'
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'failure-story', id FROM public.question_sheets WHERE name = 'Behavioral'
ON CONFLICT DO NOTHING;

INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'system-design-url', id FROM public.question_sheets WHERE name = 'Interview'
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'explain-complexity', id FROM public.question_sheets WHERE name = 'Interview'
ON CONFLICT DO NOTHING;
INSERT INTO public.question_sheet_members (question_id, sheet_id)
SELECT 'debug-production', id FROM public.question_sheets WHERE name = 'Interview'
ON CONFLICT DO NOTHING;
