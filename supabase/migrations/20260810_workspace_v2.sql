-- ============================================================================
-- AI Learning Workspace v2
-- Split-screen interactive workspace: smart notes, multi-document sessions,
-- real-time collaboration comments, document annotations (highlights &
-- bookmarks) and per-document learning progress.
--
-- New tables:
--   workspace_notes      — personal / AI / pinned / markdown notes per document
--   workspace_sessions   — multi-document sessions (which docs are open)
--   workspace_comments   — real-time collaboration (comments & discussions)
--   document_annotations — highlights / bookmarks on document text
--   workspace_progress   — pages read, time, quiz score, flashcards, confidence
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Smart Notes
-- ---------------------------------------------------------------------------

create table if not exists public.workspace_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  title text not null default 'Untitled note',
  content text not null default '',
  kind text not null default 'personal', -- personal|ai|pinned|voice|image|drawing|markdown
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspace_notes_user_idx
  on public.workspace_notes (user_id, updated_at desc);
create index if not exists workspace_notes_document_idx
  on public.workspace_notes (document_id);

-- ---------------------------------------------------------------------------
-- Multi-document sessions
-- ---------------------------------------------------------------------------

create table if not exists public.workspace_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Study session',
  document_ids uuid[] not null default '{}',
  active_document_id uuid,
  settings jsonb not null default '{}'::jsonb, -- { zoom, fontScale, mode }
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspace_sessions_user_idx
  on public.workspace_sessions (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- Real-time comments / collaboration
-- ---------------------------------------------------------------------------

create table if not exists public.workspace_comments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  session_id uuid references public.workspace_sessions(id) on delete cascade,
  parent_id uuid references public.workspace_comments(id) on delete cascade,
  content text not null,
  anchor_text text,            -- the highlighted text a comment refers to
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workspace_comments_document_idx
  on public.workspace_comments (document_id, created_at);
create index if not exists workspace_comments_session_idx
  on public.workspace_comments (session_id, created_at);

-- ---------------------------------------------------------------------------
-- Document annotations (highlights / bookmarks)
-- ---------------------------------------------------------------------------

create table if not exists public.document_annotations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  kind text not null default 'highlight', -- highlight|bookmark|note
  start_offset integer,
  end_offset integer,
  selected_text text,
  note text,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists document_annotations_user_doc_idx
  on public.document_annotations (user_id, document_id);

-- ---------------------------------------------------------------------------
-- Learning progress per document
-- ---------------------------------------------------------------------------

create table if not exists public.workspace_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_id uuid not null references public.documents(id) on delete cascade,
  pages_read integer not null default 0,
  time_spent_seconds integer not null default 0,
  topics_completed text[] not null default '{}',
  quiz_best_score numeric(5,2),
  flashcards_completed integer not null default 0,
  confidence_score numeric(5,2) not null default 0,
  reading_speed_wpm numeric(6,2),
  last_position integer,       -- character offset where the user stopped
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, document_id)
);

create index if not exists workspace_progress_user_idx
  on public.workspace_progress (user_id, updated_at desc);

-- ---------------------------------------------------------------------------
-- updated_at triggers
-- ---------------------------------------------------------------------------

create or replace function public.workspace_v2_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists workspace_notes_set_updated_at_trigger on public.workspace_notes;
create trigger workspace_notes_set_updated_at_trigger
  before update on public.workspace_notes
  for each row execute function public.workspace_v2_set_updated_at();

drop trigger if exists workspace_sessions_set_updated_at_trigger on public.workspace_sessions;
create trigger workspace_sessions_set_updated_at_trigger
  before update on public.workspace_sessions
  for each row execute function public.workspace_v2_set_updated_at();

drop trigger if exists workspace_comments_set_updated_at_trigger on public.workspace_comments;
create trigger workspace_comments_set_updated_at_trigger
  before update on public.workspace_comments
  for each row execute function public.workspace_v2_set_updated_at();

drop trigger if exists document_annotations_set_updated_at_trigger on public.document_annotations;
create trigger document_annotations_set_updated_at_trigger
  before update on public.document_annotations
  for each row execute function public.workspace_v2_set_updated_at();

drop trigger if exists workspace_progress_set_updated_at_trigger on public.workspace_progress;
create trigger workspace_progress_set_updated_at_trigger
  before update on public.workspace_progress
  for each row execute function public.workspace_v2_set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.workspace_notes enable row level security;
alter table public.workspace_sessions enable row level security;
alter table public.workspace_comments enable row level security;
alter table public.document_annotations enable row level security;
alter table public.workspace_progress enable row level security;

-- Notes: owner-only
create policy "Users can read own workspace notes"
  on public.workspace_notes for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own workspace notes"
  on public.workspace_notes for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own workspace notes"
  on public.workspace_notes for update to authenticated using (auth.uid() = user_id);
create policy "Users can delete own workspace notes"
  on public.workspace_notes for delete to authenticated using (auth.uid() = user_id);

-- Sessions: owner-only
create policy "Users can read own workspace sessions"
  on public.workspace_sessions for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own workspace sessions"
  on public.workspace_sessions for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own workspace sessions"
  on public.workspace_sessions for update to authenticated using (auth.uid() = user_id);
create policy "Users can delete own workspace sessions"
  on public.workspace_sessions for delete to authenticated using (auth.uid() = user_id);

-- Comments: shared read for documents the user owns or that are shared;
-- write only own comments. Reads are also allowed when the comment belongs
-- to a session the user owns.
create policy "Users can read comments on own or shared documents"
  on public.workspace_comments for select to authenticated
  using (
    auth.uid() = user_id
    or exists (
      select 1 from public.resources r
      where r.document_id = document_id
        and (r.owner_id = auth.uid() or r.share_scope in ('public','class','university','friends'))
    )
  );
create policy "Users can insert comments"
  on public.workspace_comments for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Users can delete own comments"
  on public.workspace_comments for delete to authenticated using (auth.uid() = user_id);

-- Annotations: owner-only
create policy "Users can read own annotations"
  on public.document_annotations for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own annotations"
  on public.document_annotations for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own annotations"
  on public.document_annotations for update to authenticated using (auth.uid() = user_id);
create policy "Users can delete own annotations"
  on public.document_annotations for delete to authenticated using (auth.uid() = user_id);

-- Progress: owner-only
create policy "Users can read own workspace progress"
  on public.workspace_progress for select to authenticated using (auth.uid() = user_id);
create policy "Users can insert own workspace progress"
  on public.workspace_progress for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can update own workspace progress"
  on public.workspace_progress for update to authenticated using (auth.uid() = user_id);
