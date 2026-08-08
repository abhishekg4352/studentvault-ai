-- ============================================================================
-- student_profile — the single evolving education profile behind the
-- personalized StudentVault experience. One account, one profile, which the
-- student updates as they move from school → college → placement → career.
-- ============================================================================

create table if not exists public.student_profile (
  id uuid default gen_random_uuid() primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  education_level text check (education_level in ('school', 'diploma', 'college', 'competitive', 'placement', 'professional')),
  class text,
  board text,
  medium text,
  stream text,
  stream_combination text,
  degree text,
  university text,
  branch text,
  semester text,
  competitive_exam text,
  placement_domain text,
  preferred_language text,
  career_goal text,
  onboarding_completed boolean not null default false,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

-- Only ever one profile per user.
create unique index if not exists student_profile_user_idx on public.student_profile(user_id);

alter table public.student_profile enable row level security;

drop policy if exists "Users can view own student profile" on public.student_profile;
create policy "Users can view own student profile"
  on public.student_profile for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own student profile" on public.student_profile;
create policy "Users can insert own student profile"
  on public.student_profile for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own student profile" on public.student_profile;
create policy "Users can update own student profile"
  on public.student_profile for update
  using (auth.uid() = user_id);

drop policy if exists "Users can delete own student profile" on public.student_profile;
create policy "Users can delete own student profile"
  on public.student_profile for delete
  using (auth.uid() = user_id);

-- Keep updated_at fresh
create or replace function public.handle_updated_at_student_profile()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists student_profile_set_updated_at on public.student_profile;
create trigger student_profile_set_updated_at
  before update on public.student_profile
  for each row execute function public.handle_updated_at_student_profile();
