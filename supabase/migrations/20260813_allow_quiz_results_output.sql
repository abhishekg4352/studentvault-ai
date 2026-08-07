-- ============================================================================
-- Allow action = 'quiz_results' on public.workspace_outputs.
--
-- /api/quiz/[id]/results has always written this action, but it was never
-- added to the CHECK constraint, so every upsert violated it. The route logged
-- the failure and returned success anyway, so quiz results were scored and
-- shown to the student but never persisted — quiz history and any analytics
-- built on it have silently had no data.
--
-- The companion fix is in the route: its ON CONFLICT target was
-- (document_id, action), which matches no unique constraint. The real one is
-- (document_id, user_id, action).
-- ============================================================================

alter table public.workspace_outputs
  drop constraint if exists workspace_outputs_action_check;

alter table public.workspace_outputs
  add constraint workspace_outputs_action_check
  check (action in (
    'summary',
    'notes',
    'questions',
    'flashcards',
    'learning_hub',
    'ai_tutor',
    'quiz',
    'quiz_results'
  ));
