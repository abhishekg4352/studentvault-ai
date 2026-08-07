# Database Recovery Plan

**Status: awaiting approval. Nothing has been applied.**

The live database is missing 16 of 25 tables. The application code is correct;
the schema is behind it. This playbook restores the schema using the standard
Supabase migration workflow — no migration files are rewritten and no manual SQL
patches are used.

## How this was established

All live-state findings are **VERIFIED** by read-only probes against the
project's PostgREST endpoint using the anon key from `.env.local`. No writes
were performed. Where the anon key cannot see something — notably RLS policy
definitions — the finding is marked **UNVERIFIED** and there is a SQL query to
settle it once you have database access.

---

## 1. Expected vs live schema

### Tables present (5) — VERIFIED

`profiles` · `documents` · `previous_papers` · `academic_tasks` ·
`student_profile`

### Tables missing (16) — VERIFIED

| Missing table | From migration |
|---|---|
| `workspace_outputs` | `20250101000000_workspace_outputs` |
| `learning_progress` | `20250103000000_learning_hub` |
| `tutor_sessions` | `20250104000000_tutor` |
| `generated_papers` | `20260806_saved_papers` |
| `dashboard_templates`, `dashboard_settings`, `subject_catalog`, `user_subjects`, `recommendations`, `study_sessions`, `student_metrics` | `20260808_dashboard_engine` |
| `subjects`, `topics`, `subtopics`, `resources`, `resource_tags`, `resource_views`, `resource_bookmarks`, `resource_history`, `resource_recommendations` | `20260809_smart_vault` |
| `workspace_sessions`, `workspace_notes`, `workspace_comments`, `document_annotations`, `workspace_progress` | `20260810_workspace_v2` |

### Column-level differences — VERIFIED

**`documents`** — the live table does **not** match `phase1_init`:

| Column | Live | Expected by `phase1_init` |
|---|---|---|
| `file_type`, `file_path`, `file_size`, `storage_provider` | **absent** | present |
| `deleted_at`, `deleted_by` | **absent** | present |
| `type`, `storage_path`, `size_bytes` | present | added by `20260809` |
| `is_starred`, `updated_at` | present | added by `20250102` |

> **No action required.** The application references only `type`,
> `storage_path` and `size_bytes` — verified by scanning `src/lib/vault/`,
> `src/app/api/documents/` and `src/app/api/upload/`. Nothing reads the absent
> columns, and `softDeleteDocument` does not touch `deleted_at`. Adding them
> would be a schema change with no consumer.

**`previous_papers`** — `deleted_at` absent (`42703`), so the papers trash
feature is non-functional.

**`academic_tasks`** — live table is the **simple-tasks (2026) shape**:
`task_date`/`recurring`/`template_id`/`done_on` present; `priority`/
`linked_document_id` absent. This is the shape the application expects.

### RLS state — INFERRED

Anonymous reads return zero rows from all five existing tables, including
`documents`, which certainly holds rows. That is consistent with RLS being
active and correctly scoped. It is **not proof** — policy definitions cannot be
enumerated with the anon key. Settle it with the query in step 5.

---

## 2. Migration classification

| # | Migration | State | Safe to re-run? |
|---|---|---|---|
| 1 | `20250101000000_phase1_init` | **Partially applied** — tables exist, `documents` shape differs | ❌ **No** — 16 unguarded `create policy` + 3 unguarded `create trigger` on existing tables |
| 2 | `20250101000000_workspace_outputs` | **Missing** | ✅ Yes |
| 3 | `20250102000000_vault_management` | **Applied** | ✅ Yes (all `if not exists`) |
| 4 | `20250103000000_learning_hub` | **Missing** | ✅ Yes |
| 5 | `20250104000000_tutor` | **Missing** | ✅ Yes |
| 6 | `20250105000000_quiz` | **Missing** | ✅ Yes — depends on #2 |
| 7 | `20250106000000_academic_tasks` | **Not applied** | ❌ **No** — see below |
| 8 | `20260804_simple_tasks` | **Applied** | ✅ Yes (guarded) |
| 9 | `20260805_private_papers` | **UNVERIFIED** — policy-only | ✅ Yes (guarded) |
| 10 | `20260806_saved_papers` | **Missing** | ✅ Yes |
| 11 | `20260807_papers_trash` | **Missing** | ✅ Yes — depends on #10 |
| 12 | `20260807_student_profile` | **Applied** | ✅ Yes (guarded) |
| 13 | `20260808_dashboard_engine` | **Missing** | ✅ Yes |
| 14 | `20260809_smart_vault` | **Partially applied** — 3 `documents` columns only | ✅ Yes — column adds are `if not exists`, tables are missing, policies target the new tables |
| 15 | `20260810_workspace_v2` | **Missing** | ✅ Yes |
| 16 | `20260811_fix_profiles_email_exposure` | **UNVERIFIED** | ✅ Yes (guarded) |
| 17 | `20260812_reconcile_academic_tasks` | **Missing** — will no-op | ✅ Yes (guarded) |
| 18 | `20260813_allow_quiz_results_output` | **Missing** — depends on #2 | ✅ Yes |
| 19 | `20260814_workspace_query_indexes` | **Missing** — depends on #15 | ✅ Yes |

### The two that must be repaired, not run

**#1 `20250101000000_phase1_init`**
*Why it must not run:* `profiles`, `documents` and `previous_papers` already
exist with policies. The file issues 16 `create policy` and 3 `create trigger`
statements with no `drop ... if exists`, so the first one aborts the whole push
with `policy "..." already exists`.
*Rollback:* none needed — repair only writes to the migration history table.

**#7 `20250106000000_academic_tasks`**
*Why it must not run:* `create table if not exists` no-ops against the existing
2026-shaped table, then line 31 runs
`create index ... on public.academic_tasks(linked_document_id)` against a column
that does not exist → `42703`, push aborts.
*Rollback:* none needed.

### Why the two were skipped originally — INFERRED

Both duplicated version prefixes show exactly one file applied and one missing:

| Version | Applied | Missing |
|---|---|---|
| `20250101000000` | `_phase1_init` | `_workspace_outputs` |
| `20260807` | `_student_profile` | `_papers_trash` |

Supabase identifies a migration by version prefix, so marking one applied hides
its twin. Two-for-two is a strong pattern but the mechanism was not observed.
**This is why step 2 below inspects `migration list` before repairing anything.**

---

## 3. Objects to be created

Totals for the missing migrations, so the post-recovery verification has
expected numbers:

| Migration | Tables | Indexes | Policies | Triggers | Functions | Seed |
|---|---|---|---|---|---|---|
| `_workspace_outputs` | 1 | 3 | 4 | 1 | 1 | – |
| `_learning_hub` | 1 | 1 | 4 | 1 | 1 | – |
| `_tutor` | 1 | 2 | 4 | 1 | 1 | – |
| `_quiz` | – | – | – | – | – | – (constraint only) |
| `_saved_papers` | 1 | 1 | 3 | – | – | – |
| `_papers_trash` | – | 2 | – | – | – | – |
| `_dashboard_engine` | 7 | 5 | 20 | 3 | 1 | 2 |
| `_smart_vault` | 9 | 13 | 26 | 3 | 2 | 1 |
| `_workspace_v2` | 5 | 7 | 18 | 5 | 1 | – |
| `_allow_quiz_results` | – | – | – | – | – | – (constraint only) |
| `_query_indexes` | – | 3 | – | – | – | – |
| **Total** | **25 → 25 tables** | **37** | **79** | **14** | **7** | **3** |

**Dependencies** — the push order handles these automatically, but note:
`_quiz` and `_allow_quiz_results` alter `workspace_outputs` (from `#2`);
`_papers_trash` alters `generated_papers` (from `#10`); `_query_indexes`
indexes workspace-v2 tables (from `#15`); `resources` has FKs to `profiles`,
`documents`, `subjects`, `topics`, `subtopics`.

**Seed data** — all three inserts use `on conflict ... do nothing`, so they are
safe to re-run: `dashboard_templates`, `subject_catalog`, `subjects`.

---

## 4. Recovery playbook

> **Take a database backup first.** Supabase Dashboard → Project Settings →
> Database → Backups. Every step below is additive, but recovery from an
> unexpected state is far cheaper with a backup.

### Step 1 — Link the project

```bash
npx supabase login
npx supabase projects list
npx supabase link --project-ref <project-ref>
```

`link` prompts for the **database password** (Project Settings → Database), not
your account password.

### Step 2 — Inspect before changing anything

```bash
npx supabase migration list
```

**Stop and read this output.** It shows local versus remote versions and is the
only way to see how the CLI resolves the two duplicated prefixes. Use the exact
version strings it prints in step 3 — do not assume they match the filenames.

If the remote column is entirely empty, no migration history exists and every
migration will be attempted; repairs in step 3 become mandatory.

### Step 3 — Repair the two that must not run

```bash
npx supabase migration repair --status applied 20250101000000
npx supabase migration repair --status applied 20250106000000
```

⚠️ `20250101000000` is shared by `_phase1_init` (must not run) and
`_workspace_outputs` (must run). If `migration list` shows them as one entry,
repairing it will also suppress `_workspace_outputs`. **If that happens, stop
and report back** — the resolution is to give `_workspace_outputs` a distinct
version, which is a migration-file change and needs your approval.

Repair writes only to `supabase_migrations.schema_migrations`. It does not touch
your data.

### Step 4 — Confirm the plan before executing

```bash
npx supabase migration list
```

Expect the two repaired versions to show as applied remotely, and the remaining
missing migrations still pending.

### Step 5 — Apply

```bash
npx supabase db push
```

Expect it to apply the pending migrations in order. If it aborts, capture the
full error — the migration name and SQLSTATE identify the cause precisely, and
no partial state is written within a single migration file.

---

## 5. Verification SQL

Run in the Supabase SQL editor after the push.

```sql
-- 1. All 25 tables present
select count(*) as tables from information_schema.tables
where table_schema = 'public' and table_type = 'BASE TABLE';
-- expect 25
```

```sql
-- 2. The specific table this incident was about
select to_regclass('public.resources') as resources;
-- expect: public.resources  (not null)
```

```sql
-- 3. RLS enabled everywhere — expect ZERO rows
select c.relname from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
```

```sql
-- 4. Every table has at least one policy — expect ZERO rows
select c.relname from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
group by c.relname having count(p.polname) = 0;
```

```sql
-- 5. Permissive reads limited to shared reference data
select c.relname from pg_class c
join pg_namespace n on n.oid = c.relnamespace
join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public' and p.polcmd = 'r'
  and pg_get_expr(p.polqual, p.polrelid) = 'true';
-- expect exactly: subjects, topics, subtopics, resource_tags,
--                 subject_catalog, dashboard_templates, previous_papers
```

```sql
-- 6. Settles the UNVERIFIED profiles finding
select polname, pg_get_expr(polqual, polrelid) from pg_policy
where polrelid = 'public.profiles'::regclass and polcmd = 'r';
-- must NOT be `true` — if it is, 20260811 has not applied and every
-- user's email is readable by any account
```

```sql
-- 7. Seed data landed
select 'dashboard_templates' t, count(*) from public.dashboard_templates
union all select 'subject_catalog', count(*) from public.subject_catalog
union all select 'subjects', count(*) from public.subjects;
-- all non-zero
```

```sql
-- 8. The quiz-results constraint
select pg_get_constraintdef(oid) from pg_constraint
where conname = 'workspace_outputs_action_check';
-- must include 'quiz_results'
```

---

## 6. Functional verification

After the SQL checks pass:

- [ ] **Upload a file** → succeeds with no "failed to index" error. This is the
      reported incident.
- [ ] The resource appears in `/vault`
- [ ] Search returns it
- [ ] Open a workspace; generate a summary (exercises `workspace_outputs`)
- [ ] Create a note and an annotation (exercises `workspace_v2`)
- [ ] Load `/dashboard` (exercises the dashboard engine tables)
- [ ] Complete a quiz, then confirm persistence:
```sql
select count(*) from public.workspace_outputs where action = 'quiz_results';
-- ≥ 1
```
- [ ] As a second user, request the first user's document via
      `/api/documents/<id>/download` → **404**

The instrumentation added during the investigation stays in place: if anything
still fails, `[library:createFileResource]` now logs the Postgres code, message,
details and hint rather than `returned null`.

---

## 7. Rollback

Every migration in this plan is **additive** — no `drop table`, no
`drop column`, no `truncate`. Creating the 16 missing tables cannot affect the
5 that exist or their data.

| Scenario | Action |
|---|---|
| Push aborts partway | No partial state within a file. Fix the reported error and re-run `db push`. |
| A migration applied but is unwanted | `migration repair --status reverted <version>`, then drop the objects it created. |
| Catastrophic | Restore the backup from before step 1. |

**Application rollback is unaffected.** The current build already runs against
the 5-table database (badly); it will run correctly against the full one.
Nothing in this plan requires a code deploy.

---

## 8. What this does not fix

- **`previous_papers` / `documents` column divergence** — deliberately left
  alone. The application does not reference the absent columns.
- **Duplicate migration version prefixes** — the underlying cause of the
  original skips. Resolving it means renaming migration files, which is a
  history change requiring separate approval.
- **The RLS suite still has not run.** Once the schema is whole, provision the
  test project per `DEPLOYMENT_READINESS.md` and run `npm test`; authorization
  remains STATICALLY VERIFIED until it reports 185 passed.
