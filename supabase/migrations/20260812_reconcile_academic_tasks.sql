-- ============================================================================
-- Reconcile the two conflicting definitions of public.academic_tasks.
--
-- 20250106000000_academic_tasks.sql and 20260804_simple_tasks.sql both create
-- the table with incompatible shapes. Migrations run in timestamp order, so on
-- a fresh database the 2025 definition creates the table and the 2026 one's
-- `create table if not exists` becomes a no-op.
--
-- The 2026 file recovers most of that: it follows up with explicit
-- `add column if not exists` statements, so task_date, recurring, template_id,
-- reminder_fired and done_on do get created. What it cannot recover are the
-- NOT NULL constraints carried by the 2025 definition:
--
--   * due_at is NOT NULL there but optional in the simple-tasks model — the
--     app inserts due_at = null whenever a task has no timer;
--   * type and priority are NOT NULL with no default, and the app never
--     supplies them (see src/lib/tasks/actions.ts).
--
-- So on a fresh database every task insert fails on a not-null violation,
-- while an existing 2026-shaped database works fine — the divergence stays
-- invisible in development.
--
-- The simple-tasks shape is canonical. This migration converges any database
-- onto it, whichever definition happens to be present. It is idempotent and
-- non-destructive: legacy columns are kept (so no data is lost) but made
-- optional, since the application never populates them.
-- ============================================================================

-- --------------------------------------------------------------------------
-- 1. Add the simple-tasks columns when they are missing.
-- --------------------------------------------------------------------------
alter table public.academic_tasks
  add column if not exists task_date      date    not null default current_date,
  add column if not exists recurring      text    not null default 'none',
  add column if not exists template_id    uuid,
  add column if not exists reminder_fired boolean not null default false,
  add column if not exists done_on        date;

-- --------------------------------------------------------------------------
-- 2. Relax constraints the simple-tasks model does not satisfy.
--    Each column is guarded: it exists only on databases created from the
--    2025 definition.
-- --------------------------------------------------------------------------
do $$
begin
  -- due_at is optional: a task may be scheduled for a day with no set time.
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'academic_tasks'
      and column_name  = 'due_at'
      and is_nullable  = 'NO'
  ) then
    alter table public.academic_tasks alter column due_at drop not null;
  end if;

  -- Legacy required columns the application never supplies.
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'academic_tasks'
      and column_name  = 'type'
      and is_nullable  = 'NO'
  ) then
    alter table public.academic_tasks alter column type drop not null;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'academic_tasks'
      and column_name  = 'priority'
      and is_nullable  = 'NO'
  ) then
    alter table public.academic_tasks alter column priority drop not null;
  end if;
end $$;

-- --------------------------------------------------------------------------
-- 3. Constraints and relationships for the simple-tasks columns.
-- --------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'academic_tasks_recurring_check'
  ) then
    alter table public.academic_tasks
      add constraint academic_tasks_recurring_check
      check (recurring in ('none', 'daily', 'weekly'));
  end if;

  -- A recurring task's instances point back at their template row.
  if not exists (
    select 1 from pg_constraint
    where conname = 'academic_tasks_template_id_fkey'
  ) then
    alter table public.academic_tasks
      add constraint academic_tasks_template_id_fkey
      foreign key (template_id)
      references public.academic_tasks(id)
      on delete cascade;
  end if;
end $$;

-- --------------------------------------------------------------------------
-- 4. RLS — owner-scoped. Re-asserted so the outcome does not depend on which
--    of the two original migrations created the table.
--
--    Indexes are already handled by 20260804_simple_tasks.sql
--    (user_date, user_status, and the unique template_id/task_date guard).
-- --------------------------------------------------------------------------
alter table public.academic_tasks enable row level security;

-- Retire the differently-named policies from the two earlier migrations so the
-- table ends up with exactly one policy per operation.
drop policy if exists "Users can view own tasks"   on public.academic_tasks;
drop policy if exists "Users can insert own tasks" on public.academic_tasks;
drop policy if exists "Users can update own tasks" on public.academic_tasks;
drop policy if exists "Users can delete own tasks" on public.academic_tasks;

drop policy if exists academic_tasks_select_own on public.academic_tasks;
create policy academic_tasks_select_own
  on public.academic_tasks for select
  using (auth.uid() = user_id);

drop policy if exists academic_tasks_insert_own on public.academic_tasks;
create policy academic_tasks_insert_own
  on public.academic_tasks for insert
  with check (auth.uid() = user_id);

drop policy if exists academic_tasks_update_own on public.academic_tasks;
create policy academic_tasks_update_own
  on public.academic_tasks for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists academic_tasks_delete_own on public.academic_tasks;
create policy academic_tasks_delete_own
  on public.academic_tasks for delete
  using (auth.uid() = user_id);
