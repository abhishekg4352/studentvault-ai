-- ============================================================================
-- Learning Hub: extend cache, add progress table
-- ============================================================================
-- 1) Extend workspace_outputs.action CHECK to include Learning Hub sections
-- 2) Add learning_progress table for future persistence (UI computes locally
--    in v1; persistence plugs in without schema change later)
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Extend workspace_outputs.action CHECK constraint
-- ---------------------------------------------------------------------------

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
    'key_concepts',
    'learning_objectives',
    'difficulty',
    'revision_checklist',
    'definitions',
    'formulae',
    'common_mistakes',
    'memory_tricks'
  ));

-- ---------------------------------------------------------------------------
-- Learning Progress (future-persistence-ready)
-- ---------------------------------------------------------------------------

create table if not exists public.learning_progress (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  document_id     uuid not null references public.documents(id) on delete cascade,
  summary_done    boolean not null default false,
  notes_done      boolean not null default false,
  flashcards_done boolean not null default false,
  questions_done  boolean not null default false,
  revision_done   boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint learning_progress_user_doc_unique unique (user_id, document_id)
);

create index if not exists learning_progress_user_doc_idx
  on public.learning_progress (user_id, document_id);

alter table public.learning_progress enable row level security;

drop policy if exists learning_progress_select_own on public.learning_progress;
create policy learning_progress_select_own
  on public.learning_progress for select
  using (auth.uid() = user_id);

drop policy if exists learning_progress_insert_own on public.learning_progress;
create policy learning_progress_insert_own
  on public.learning_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists learning_progress_update_own on public.learning_progress;
create policy learning_progress_update_own
  on public.learning_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists learning_progress_delete_own on public.learning_progress;
create policy learning_progress_delete_own
  on public.learning_progress for delete
  using (auth.uid() = user_id);

create or replace function public.learning_progress_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists learning_progress_set_updated_at_trigger
  on public.learning_progress;

create trigger learning_progress_set_updated_at_trigger
  before update on public.learning_progress
  for each row
  execute function public.learning_progress_set_updated_at();
