-- ============================================================================
-- Simple Tasks (daily lists, timers, recurring, 1-week history)
-- ============================================================================
-- Idempotent: creates the table if missing and adds any missing columns, so it
-- is safe to run even if an older academic_tasks migration already ran.

create table if not exists public.academic_tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  due_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  task_date date not null default current_date,
  recurring text not null default 'none' check (recurring in ('none', 'daily', 'weekly')),
  template_id uuid references public.academic_tasks(id) on delete cascade,
  reminder_fired boolean not null default false,
  done_on date,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Make sure any older variant of the table has all the new columns.
alter table public.academic_tasks add column if not exists task_date date not null default current_date;
alter table public.academic_tasks add column if not exists recurring text not null default 'none';
alter table public.academic_tasks add column if not exists template_id uuid references public.academic_tasks(id) on delete cascade;
alter table public.academic_tasks add column if not exists reminder_fired boolean not null default false;
alter table public.academic_tasks add column if not exists done_on date;

create index if not exists academic_tasks_user_date_idx on public.academic_tasks(user_id, task_date);
create index if not exists academic_tasks_user_status_idx on public.academic_tasks(user_id, status);

-- Guard against duplicate daily/weekly instances when two tabs roll over at once.
drop index if exists academic_tasks_template_task_date_idx;
create unique index academic_tasks_template_task_date_idx
  on public.academic_tasks(template_id, task_date)
  where template_id is not null;

alter table public.academic_tasks enable row level security;

drop policy if exists "Users can view own tasks" on public.academic_tasks;
create policy "Users can view own tasks"
  on public.academic_tasks for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own tasks" on public.academic_tasks;
create policy "Users can insert own tasks"
  on public.academic_tasks for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own tasks" on public.academic_tasks;
create policy "Users can update own tasks"
  on public.academic_tasks for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own tasks" on public.academic_tasks;
create policy "Users can delete own tasks"
  on public.academic_tasks for delete
  using (auth.uid() = user_id);

-- Keep updated_at fresh
create or replace function public.handle_updated_at_academic_tasks()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists academic_tasks_set_updated_at on public.academic_tasks;
create trigger academic_tasks_set_updated_at
  before update on public.academic_tasks
  for each row execute function public.handle_updated_at_academic_tasks();
