-- ============================================================================
-- Academic Tasks: Deadline and Reminder System
-- ============================================================================
-- Creates a table for students to track assignments, exams, submissions, and study deadlines.
-- Connects to the Today Dashboard to show upcoming tasks.
-- ============================================================================

-- NOTE: this definition is superseded by 20260804_simple_tasks.sql and
-- reconciled by 20260812_reconcile_academic_tasks.sql, which converges the
-- table onto the simple-tasks shape the application actually uses.
-- `if not exists` keeps this a no-op on databases that already have the table.
create table if not exists public.academic_tasks (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  course text,
  type text not null check (type in ('assignment', 'exam', 'quiz', 'project', 'study', 'other')),
  priority text not null check (priority in ('low', 'medium', 'high')),
  due_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'completed')),
  linked_document_id uuid references public.documents(id) on delete set null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Create indexes for performance
create index academic_tasks_user_id_idx on public.academic_tasks(user_id);
create index academic_tasks_due_at_idx on public.academic_tasks(due_at);
create index academic_tasks_status_idx on public.academic_tasks(status);
create index academic_tasks_linked_document_id_idx on public.academic_tasks(linked_document_id);

-- Enable RLS
alter table public.academic_tasks enable row level security;

-- RLS Policies
-- Users can read their own tasks
create policy "Users can view own tasks"
  on public.academic_tasks for select
  using (auth.uid() = user_id);

-- Users can insert their own tasks
create policy "Users can insert own tasks"
  on public.academic_tasks for insert
  with check (auth.uid() = user_id);

-- Users can update their own tasks
create policy "Users can update own tasks"
  on public.academic_tasks for update
  using (auth.uid() = user_id);

-- Users can delete their own tasks
create policy "Users can delete own tasks"
  on public.academic_tasks for delete
  using (auth.uid() = user_id);

-- Function to update updated_at timestamp
create or replace function public.handle_updated_at_academic_tasks()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- Trigger to auto-update updated_at
create trigger on_update_academic_tasks
  before update on public.academic_tasks
  for each row
  execute function public.handle_updated_at_academic_tasks();
