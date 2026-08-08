-- ============================================================================
-- Nudge PostgREST's schema cache for tables that exist in Postgres and are
-- marked "applied" in migration history, but were verified (live, via the
-- PostgREST REST endpoint) to return 404 PGRST205 — "Could not find the
-- table in the schema cache".
--
-- This is a known-different problem from a missing migration: the objects
-- are there, but PostgREST's in-memory route cache does not reflect them.
-- `workspace_outputs` was independently verified to be in this exact state
-- and became visible on its own between two checks in the same session,
-- proving the cache does eventually refresh — this migration is a
-- deliberate nudge rather than a guess. A `COMMENT ON TABLE` is a real DDL
-- statement that fires Postgres's ddl_command_end event trigger, which is
-- the mechanism Supabase's platform uses to auto-notify PostgREST to
-- reload, and it changes nothing about the table's structure, data, or
-- permissions.
--
-- Each block checks the table actually exists before touching it, so this
-- migration cannot fail even if any one of these tables turns out not to
-- exist yet for a reason this migration doesn't know about.
-- ============================================================================

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'resources'
  ) then
    comment on table public.resources is
      'Smart Vault resources.';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'generated_papers'
  ) then
    comment on table public.generated_papers is
      'Saved AI-generated practice papers.';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'subjects'
  ) then
    comment on table public.subjects is
      'Smart Vault subject taxonomy (shared reference data).';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'subject_catalog'
  ) then
    comment on table public.subject_catalog is
      'Dashboard subject catalog (shared reference data).';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'dashboard_templates'
  ) then
    comment on table public.dashboard_templates is
      'Dashboard widget templates per education level (shared reference data).';
  end if;

  if exists (
    select 1 from information_schema.tables
    where table_schema = 'public' and table_name = 'workspace_sessions'
  ) then
    comment on table public.workspace_sessions is
      'Multi-document AI workspace sessions.';
  end if;
end $$;

notify pgrst, 'reload schema';
