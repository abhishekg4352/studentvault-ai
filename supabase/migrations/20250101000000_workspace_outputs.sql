-- ============================================================================
-- workspace_outputs: persistent cache for AI-generated workspace content
-- ============================================================================
-- Stores the most recent AI output per (document_id, action) so subsequent
-- requests can be served without re-invoking the model. Includes provider and
-- model columns as metadata so future multi-provider coexistence (Ollama,
-- Groq, OpenAI) does not require schema changes.
-- ============================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Table
-- ---------------------------------------------------------------------------

create table if not exists public.workspace_outputs (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents(id) on delete cascade,
  user_id     uuid not null references auth.users(id) on delete cascade,
  action      text not null
                check (action in ('summary', 'notes', 'questions', 'flashcards')),
  content     jsonb not null,
  provider    text not null,
  model       text not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint workspace_outputs_document_action_unique unique (document_id, user_id, action)
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

create index if not exists workspace_outputs_document_id_idx
  on public.workspace_outputs (document_id);

create index if not exists workspace_outputs_user_id_idx
  on public.workspace_outputs (user_id);

create index if not exists workspace_outputs_document_action_idx
  on public.workspace_outputs (document_id, action);

-- ---------------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------------

create or replace function public.workspace_outputs_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists workspace_outputs_set_updated_at_trigger
  on public.workspace_outputs;

create trigger workspace_outputs_set_updated_at_trigger
  before update on public.workspace_outputs
  for each row
  execute function public.workspace_outputs_set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.workspace_outputs enable row level security;

drop policy if exists workspace_outputs_select_own on public.workspace_outputs;
create policy workspace_outputs_select_own
  on public.workspace_outputs
  for select
  using (auth.uid() = user_id);

drop policy if exists workspace_outputs_insert_own on public.workspace_outputs;
create policy workspace_outputs_insert_own
  on public.workspace_outputs
  for insert
  with check (auth.uid() = user_id);

drop policy if exists workspace_outputs_update_own on public.workspace_outputs;
create policy workspace_outputs_update_own
  on public.workspace_outputs
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists workspace_outputs_delete_own on public.workspace_outputs;
create policy workspace_outputs_delete_own
  on public.workspace_outputs
  for delete
  using (auth.uid() = user_id);
