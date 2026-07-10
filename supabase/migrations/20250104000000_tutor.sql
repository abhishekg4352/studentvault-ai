-- ============================================================================
-- AI Tutor: session persistence
-- ============================================================================
-- Adds:
--   - tutor_sessions table with RLS, size constraints, ownership enforcement
--   - workspace_outputs.action CHECK extended with 'ai_tutor'
-- ============================================================================

create table if not exists public.tutor_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references auth.users(id) on delete cascade,
  document_id     uuid not null references public.documents(id) on delete cascade,
  mode            text not null
                    check (mode in ('explain','socratic','practice','doubt','viva_lite')),
  title           text not null,
  messages        jsonb not null default '[]'::jsonb,
  misconceptions  jsonb not null default '[]'::jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint tutor_sessions_title_length check (char_length(title) between 1 and 200),
  constraint tutor_sessions_messages_size check (octet_length(messages::text) < 1000000),
  constraint tutor_sessions_misconceptions_size check (octet_length(misconceptions::text) < 100000)
);

create index if not exists tutor_sessions_user_doc_idx
  on public.tutor_sessions (user_id, document_id, updated_at desc);

create index if not exists tutor_sessions_user_updated_idx
  on public.tutor_sessions (user_id, updated_at desc);

alter table public.tutor_sessions enable row level security;

drop policy if exists tutor_sessions_select_own on public.tutor_sessions;
create policy tutor_sessions_select_own
  on public.tutor_sessions for select
  using (auth.uid() = user_id);

drop policy if exists tutor_sessions_insert_own on public.tutor_sessions;
create policy tutor_sessions_insert_own
  on public.tutor_sessions for insert
  with check (auth.uid() = user_id);

drop policy if exists tutor_sessions_update_own on public.tutor_sessions;
create policy tutor_sessions_update_own
  on public.tutor_sessions for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists tutor_sessions_delete_own on public.tutor_sessions;
create policy tutor_sessions_delete_own
  on public.tutor_sessions for delete
  using (auth.uid() = user_id);

create or replace function public.tutor_sessions_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists tutor_sessions_set_updated_at_trigger on public.tutor_sessions;
create trigger tutor_sessions_set_updated_at_trigger
  before update on public.tutor_sessions
  for each row
  execute function public.tutor_sessions_set_updated_at();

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
      'ai_tutor'
    ));
