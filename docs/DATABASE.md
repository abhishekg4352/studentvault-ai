# Database

Supabase Postgres. Schema lives in `supabase/migrations/`, applied in filename
(timestamp) order.

```bash
npx supabase db push     # apply pending migrations
```

## Conventions

- `id uuid primary key default gen_random_uuid()`
- Ownership column is `user_id` referencing `auth.users(id) on delete cascade`
  (the three original tables use `owner_id` referencing `profiles(id)`)
- `created_at` / `updated_at` as `timestamptz not null default now()`
- `updated_at` maintained by a trigger, never by the client
- Enums expressed as `text` + `check (... in (...))`
- Soft delete via `deleted_at`, never a hard `DELETE`, where history matters
- **Every table enables RLS with owner-scoped policies in the same migration**

## Tables by module

### Identity

| Table | Purpose |
|---|---|
| `profiles` | Account identity — email, name, avatar, institution, major. Created by the `on_auth_user_created` trigger. |
| `student_profile` | Education profile — level, class, board, stream, degree, exam, career goal, onboarding state. One row per user. |

### Resource Vault

| Table | Purpose |
|---|---|
| `documents` | Uploaded files — storage path, type, size, starred, soft delete |
| `resources` | Smart vault resources |
| `subjects` / `topics` / `subtopics` | Shared curriculum taxonomy |
| `resource_tags` | Shared tag vocabulary |
| `resource_bookmarks` / `resource_views` / `resource_history` | Per-user interaction |
| `resource_recommendations` | Per-user suggestions |

### Papers

| Table | Purpose |
|---|---|
| `previous_papers` | Community papers hub — readable by all authenticated users |
| `generated_papers` | AI-generated practice papers (private) |

### AI Workspace

| Table | Purpose |
|---|---|
| `workspace_outputs` | Cached AI output, unique on `(document_id, user_id, action)` |
| `workspace_sessions` | Multi-document sessions |
| `workspace_notes` / `workspace_comments` / `document_annotations` | User annotations |
| `workspace_progress` | Per-document progress |
| `learning_progress` | Learning-hub completion flags, unique on `(user_id, document_id)` |

### AI Tutor

| Table | Purpose |
|---|---|
| `tutor_sessions` | Mode, title, `messages` jsonb, `misconceptions` jsonb, with size constraints (1 MB / 100 KB) |

### Planner

| Table | Purpose |
|---|---|
| `academic_tasks` | Tasks with due dates, status, recurrence — **see Known issues** |

### Dashboard

| Table | Purpose |
|---|---|
| `dashboard_templates` | Widget layout per education level (shared) |
| `dashboard_settings` | Per-user widget order and hidden widgets |
| `subject_catalog` | Curriculum subject catalog (shared) |
| `user_subjects` | Provisioned per student, with progress |
| `recommendations` | Generated suggestions, dismissible, expiring |
| `study_sessions` | Study time, sourced from the Pomodoro timer |
| `student_metrics` | Key/value jsonb metrics (e.g. attendance) |

## Row Level Security

RLS is the **only** authorization layer — there is no service-role key in the
application. Full model in `SECURITY.md`.

Standard pattern:

```sql
alter table public.<t> enable row level security;

create policy <t>_select_own on public.<t> for select using (auth.uid() = user_id);
create policy <t>_insert_own on public.<t> for insert with check (auth.uid() = user_id);
create policy <t>_update_own on public.<t> for update using (auth.uid() = user_id)
                                                with check (auth.uid() = user_id);
create policy <t>_delete_own on public.<t> for delete using (auth.uid() = user_id);
```

`using (true)` is permitted **only** for deliberately shared reference data:
`subject_catalog`, `dashboard_templates`, `subjects`, `topics`, `subtopics`,
`resource_tags`, and `previous_papers` (community hub). Never for user PII.

## Storage buckets

| Bucket | Public | Access |
|---|---|---|
| `vault` | No | Owner only, enforced by folder prefix `{uid}/...` |
| `papers` | No | Any authenticated user may read (community hub); write/delete owner only |

## Known issues

### `academic_tasks` is defined twice — blocks fresh deploys

Two migrations create the same table with **incompatible** schemas:

| Migration | Shape |
|---|---|
| `20250106000000_academic_tasks.sql` | `description`, `course`, `type`, `priority`, `due_at NOT NULL`, `linked_document_id` |
| `20260804_simple_tasks.sql` | `task_date`, `recurring`, `template_id`, `reminder_fired`, `done_on`, nullable `due_at` |

Because migrations run in timestamp order, the 2025 file wins. The 2026 file uses
`create table if not exists`, so it silently becomes a no-op and its columns are
never created.

The application code uses the **2026** shape — `task_date`, `recurring`,
`template_id`, `reminder_fired`, and `done_on` are referenced throughout
`src/components/tasks/`. On a fresh database the Planner module is therefore
broken. Worse, the 2025 file omits `if not exists`, so on a database where the
2026 table already exists the migration errors outright.

**Resolution required before any deploy.** Decide which shape is canonical, delete
or rewrite the other, and add a migration that reconciles existing databases.

### Profile has no history

`student_profile` is a mutable snapshot. Advancing Class 9 → Class 10 overwrites
the row, destroying the longitudinal record the product's premise depends on. See
`ROADMAP.md` → Profile v2.

### No age or consent columns

Nothing records date of birth or consent state, so minor-status rules cannot be
enforced. See `SECURITY.md`.
