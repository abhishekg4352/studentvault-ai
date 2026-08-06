-- ============================================================================
-- Smart Resource Vault 2.0
-- An intelligent educational library: resources are automatically organized,
-- tagged, analyzed and recommended by AI.
--
-- New tables:
--   subjects                 — taxonomy (seeded per education level)
--   topics                   — topics within a subject
--   subtopics                — subtopics within a topic
--   resources                — the core resource record (files AND links)
--   resource_tags            — free-form tags on a resource
--   resource_views           — per-view tracking (popularity / trending)
--   resource_bookmarks       — bookmark | favorite | pin | complete | archive
--   resource_history         — reading progress per user
--   resource_recommendations — persisted AI recommendations per user
--
-- The documents table stays the source of truth for file storage & the AI
-- workspace; resources optionally link to a document (document_id) so file
-- resources and link resources live in one searchable catalog.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. Normalize documents columns the app writes (kept idempotent so fresh
--    databases created from these migrations match the code, which inserts
--    type / storage_path / size_bytes).
-- ---------------------------------------------------------------------------

alter table public.documents add column if not exists type text;
alter table public.documents add column if not exists storage_path text;
alter table public.documents add column if not exists size_bytes bigint;

-- ---------------------------------------------------------------------------
-- 1. Taxonomy: subjects / topics / subtopics
-- ---------------------------------------------------------------------------

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  education_level text not null default 'general',
  name text not null,
  icon text not null default 'BookOpen',
  color text not null default 'sky',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (education_level, name)
);

create table if not exists public.topics (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid references public.subjects(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (subject_id, name)
);

create table if not exists public.subtopics (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid references public.topics(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (topic_id, name)
);

-- ---------------------------------------------------------------------------
-- 2. Resources — the core catalog record
-- ---------------------------------------------------------------------------

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  -- For file resources uploaded through the vault: the underlying document
  -- (storage + AI workspace). For link resources this stays null.
  document_id uuid references public.documents(id) on delete set null,

  -- What kind of resource this is
  resource_type text not null default 'pdf', -- pdf|ppt|docx|txt|image|video|audio|link|github|drive|youtube|zip|code
  title text not null,
  description text,
  url text,                    -- populated for link resources
  source_name text,            -- e.g. "YouTube", "GitHub", "Google Drive"

  -- File metadata (mirrors documents for quick reads without a join)
  storage_path text,
  mime_type text,
  size_bytes bigint,

  -- AI-detected organization
  subject_id uuid references public.subjects(id) on delete set null,
  topic_id uuid references public.topics(id) on delete set null,
  subtopic_id uuid references public.subtopics(id) on delete set null,
  education_level text,
  board text,
  semester text,
  branch text,
  difficulty text,             -- beginner|intermediate|advanced
  language text,
  keywords text[] not null default '{}',
  estimated_reading_minutes integer,
  summary text,
  important_topics jsonb,      -- [{ topic, weight }]

  -- Full AI analysis payload + status
  ai_metadata jsonb,
  ai_status text not null default 'pending', -- pending|analyzing|done|failed|skipped
  ai_error text,

  -- Usage
  view_count integer not null default 0,
  download_count integer not null default 0,

  -- Sharing
  share_scope text not null default 'private', -- private|friends|public|class|university

  -- Bookmark-style flags (fast path; full history in resource_bookmarks)
  is_pinned boolean not null default false,
  is_archived boolean not null default false,
  is_completed boolean not null default false,

  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resources_owner_created_idx
  on public.resources (owner_id, created_at desc);
create index if not exists resources_owner_type_idx
  on public.resources (owner_id, resource_type);
create index if not exists resources_owner_subject_idx
  on public.resources (owner_id, subject_id);
create index if not exists resources_ai_status_idx
  on public.resources (ai_status);
create index if not exists resources_share_scope_idx
  on public.resources (share_scope);
create index if not exists resources_keywords_gin
  on public.resources using gin (keywords);

-- ---------------------------------------------------------------------------
-- 3. Tags / views / bookmarks / history / recommendations
-- ---------------------------------------------------------------------------

create table if not exists public.resource_tags (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  tag text not null,
  created_at timestamptz not null default now(),
  unique (resource_id, tag)
);
create index if not exists resource_tags_tag_idx on public.resource_tags (tag);
create index if not exists resource_tags_resource_idx on public.resource_tags (resource_id);

create table if not exists public.resource_views (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now()
);
create index if not exists resource_views_resource_time_idx
  on public.resource_views (resource_id, viewed_at desc);
create index if not exists resource_views_user_time_idx
  on public.resource_views (user_id, viewed_at desc);

create table if not exists public.resource_bookmarks (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null,          -- bookmark|favorite|pin|complete|archive
  created_at timestamptz not null default now(),
  unique (resource_id, user_id, kind)
);
create index if not exists resource_bookmarks_user_idx
  on public.resource_bookmarks (user_id, kind);

create table if not exists public.resource_history (
  id uuid primary key default gen_random_uuid(),
  resource_id uuid not null references public.resources(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  last_opened_at timestamptz not null default now(),
  opened_count integer not null default 0,
  time_spent_seconds integer not null default 0,
  pages_read integer not null default 0,
  completion_percentage numeric(5,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (resource_id, user_id)
);
create index if not exists resource_history_user_idx on public.resource_history (user_id);

create table if not exists public.resource_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  resource_id uuid not null references public.resources(id) on delete cascade,
  score numeric(6,2) not null default 0,
  reason text,
  source text not null default 'engine', -- profile|subject|activity|weak_topic|exam|related|popular
  dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, resource_id)
);
create index if not exists resource_recommendations_user_score_idx
  on public.resource_recommendations (user_id, score desc);

-- ---------------------------------------------------------------------------
-- 4. View counter + updated_at triggers
-- ---------------------------------------------------------------------------

create or replace function public.increment_resource_views(p_resource_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.resources
  set view_count = view_count + 1
  where id = p_resource_id;
$$;

create or replace function public.resources_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists resources_set_updated_at_trigger on public.resources;
create trigger resources_set_updated_at_trigger
  before update on public.resources
  for each row execute function public.resources_set_updated_at();

drop trigger if exists resource_history_set_updated_at_trigger on public.resource_history;
create trigger resource_history_set_updated_at_trigger
  before update on public.resource_history
  for each row execute function public.resources_set_updated_at();

drop trigger if exists resource_recommendations_set_updated_at_trigger on public.resource_recommendations;
create trigger resource_recommendations_set_updated_at_trigger
  before update on public.resource_recommendations
  for each row execute function public.resources_set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.subjects enable row level security;
alter table public.topics enable row level security;
alter table public.subtopics enable row level security;
alter table public.resources enable row level security;
alter table public.resource_tags enable row level security;
alter table public.resource_views enable row level security;
alter table public.resource_bookmarks enable row level security;
alter table public.resource_history enable row level security;
alter table public.resource_recommendations enable row level security;

-- Subjects / topics / subtopics are a shared taxonomy. Authenticated users can
-- read everything and insert new nodes (the AI analyzer adds subjects/topics
-- on behalf of the owner's session). Uniqueness is enforced by the unique
-- (education_level, name) / (subject_id, name) constraints, so duplicates are
-- impossible even with concurrent inserts. No update/delete by users.
create policy "Authenticated users can read subjects"
  on public.subjects for select to authenticated using (true);
create policy "Authenticated users can insert subjects"
  on public.subjects for insert to authenticated with check (true);
create policy "Authenticated users can read topics"
  on public.topics for select to authenticated using (true);
create policy "Authenticated users can insert topics"
  on public.topics for insert to authenticated with check (true);
create policy "Authenticated users can read subtopics"
  on public.subtopics for select to authenticated using (true);
create policy "Authenticated users can insert subtopics"
  on public.subtopics for insert to authenticated with check (true);

-- Resources: owner full control; shared/public/class/university visible to all
create policy "Users can view own resources"
  on public.resources for select to authenticated
  using (auth.uid() = owner_id);

create policy "Users can view shared resources"
  on public.resources for select to authenticated
  using (
    deleted_at is null
    and share_scope in ('public', 'class', 'university', 'friends')
  );

create policy "Users can insert own resources"
  on public.resources for insert to authenticated
  with check (auth.uid() = owner_id);

create policy "Users can update own resources"
  on public.resources for update to authenticated
  using (auth.uid() = owner_id);

create policy "Users can delete own resources"
  on public.resources for delete to authenticated
  using (auth.uid() = owner_id);

-- Tags: readers can read; owner (via resource) can write
create policy "Authenticated users can read resource tags"
  on public.resource_tags for select to authenticated using (true);

create policy "Users can insert tags on own resources"
  on public.resource_tags for insert to authenticated
  with check (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = auth.uid()
    )
  );

create policy "Users can delete tags on own resources"
  on public.resource_tags for delete to authenticated
  using (
    exists (
      select 1 from public.resources r
      where r.id = resource_id and r.owner_id = auth.uid()
    )
  );

-- Views: any authenticated user can log a view; read own views only
create policy "Users can insert resource views"
  on public.resource_views for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can read own resource views"
  on public.resource_views for select to authenticated
  using (auth.uid() = user_id);

-- Bookmarks: per-user
create policy "Users can read own bookmarks"
  on public.resource_bookmarks for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own bookmarks"
  on public.resource_bookmarks for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can delete own bookmarks"
  on public.resource_bookmarks for delete to authenticated
  using (auth.uid() = user_id);

-- History: per-user
create policy "Users can read own resource history"
  on public.resource_history for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own resource history"
  on public.resource_history for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own resource history"
  on public.resource_history for update to authenticated
  using (auth.uid() = user_id);

-- Recommendations: per-user
create policy "Users can read own recommendations"
  on public.resource_recommendations for select to authenticated
  using (auth.uid() = user_id);

create policy "Users can insert own recommendations"
  on public.resource_recommendations for insert to authenticated
  with check (auth.uid() = user_id);

create policy "Users can update own recommendations"
  on public.resource_recommendations for update to authenticated
  using (auth.uid() = user_id);

create policy "Users can delete own recommendations"
  on public.resource_recommendations for delete to authenticated
  using (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6. Seed subjects from the profile subject maps (education levels)
-- ---------------------------------------------------------------------------

insert into public.subjects (education_level, name, icon, color, sort_order) values
  ('school', 'Mathematics',        'Calculator',  'blue',     1),
  ('school', 'Physics',            'Atom',        'violet',   2),
  ('school', 'Chemistry',          'FlaskConical','emerald',  3),
  ('school', 'Biology',            'Dna',         'rose',     4),
  ('school', 'English',            'BookOpen',    'amber',    5),
  ('school', 'Social Science',     'Globe',       'sky',      6),
  ('school', 'Science',            'FlaskConical','teal',     7),
  ('college','Data Structures',    'Code2',       'blue',     1),
  ('college','Operating Systems',  'Cpu',         'violet',   2),
  ('college','DBMS',               'Database',    'emerald',  3),
  ('college','Computer Networks',  'Network',     'sky',      4),
  ('college','Software Engineering','GitBranch',  'amber',    5),
  ('college','Control Systems',    'Gauge',       'blue',     1),
  ('college','Power Electronics',  'Zap',         'amber',    2),
  ('college','Electrical Machines','Cog',         'violet',   3),
  ('college','Signals & Systems',  'Activity',    'emerald',  4),
  ('college','Digital Electronics','CircuitBoard','rose',     5),
  ('college','Microprocessors',    'Cpu',         'sky',      6),
  ('college','Machine Learning',   'Brain',       'violet',   1),
  ('college','Mathematics',        'Calculator',  'blue',     2),
  ('college','Statistics',         'BarChart3',   'emerald',  3),
  ('college','Financial Accounting','Wallet',     'amber',    1),
  ('college','Corporate Finance',  'TrendingUp',  'blue',     2),
  ('college','Marketing',          'Megaphone',   'rose',     3),
  ('competitive','Physics',        'Atom',        'blue',     1),
  ('competitive','Chemistry',      'FlaskConical','emerald',  2),
  ('competitive','Mathematics',    'Calculator',  'amber',    3),
  ('competitive','Biology',        'Dna',         'rose',     4),
  ('competitive','History',        'Landmark',    'violet',   5),
  ('competitive','Polity',         'Scale',       'sky',      6),
  ('competitive','Economics',      'LineChart',   'teal',     7),
  ('competitive','Current Affairs','Newspaper',   'orange',   8),
  ('placement','DSA Practice',     'Code2',       'blue',     1),
  ('placement','Operating Systems','Cpu',         'violet',   2),
  ('placement','DBMS',             'Database',    'emerald',  3),
  ('placement','Computer Networks','Network',     'sky',      4),
  ('placement','Aptitude',         'Calculator',  'amber',    5),
  ('professional','Career Skills', 'Briefcase',   'blue',     1),
  ('professional','Leadership',    'Users',       'violet',   2),
  ('professional','Data Science',  'Brain',       'emerald',  3),
  ('professional','Project Management','Kanban',  'amber',    4),
  ('general', 'General',           'BookOpen',    'slate',    99)
on conflict (education_level, name) do nothing;
