-- ============================================================================
-- Vault management: per-document flags and audit columns
-- ============================================================================
-- Adds columns required by the Vault Management System:
--   - is_starred: star toggle per document
--   - updated_at: last-modified timestamp (for rename, star toggles, etc.)
-- ============================================================================

alter table public.documents
  add column if not exists is_starred boolean not null default false;

alter table public.documents
  add column if not exists updated_at timestamptz not null default now();

create index if not exists documents_user_starred_idx
  on public.documents (owner_id, is_starred);

create index if not exists documents_user_updated_idx
  on public.documents (owner_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- updated_at trigger (reuses the same pattern as workspace_outputs)
-- ---------------------------------------------------------------------------

create or replace function public.documents_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists documents_set_updated_at_trigger on public.documents;

create trigger documents_set_updated_at_trigger
  before update on public.documents
  for each row
  execute function public.documents_set_updated_at();
