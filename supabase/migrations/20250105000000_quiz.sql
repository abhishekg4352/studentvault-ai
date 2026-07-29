-- ============================================================================
-- Quiz Engine: extend workspace_outputs.action CHECK
-- ============================================================================
-- Adds 'quiz' to the allowed action values.
-- No data backfill required; no other tables affected.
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
      'quiz'
    ));
