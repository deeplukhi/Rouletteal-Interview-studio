REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.set_updated_at() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_solved_question(text, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.current_streak_value() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.record_solved_question(text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_streak_value() TO authenticated;