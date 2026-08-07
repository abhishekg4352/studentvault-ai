# Migration Validation Report

**Release:** v0.2.0 · **Migrations:** 19 · **Status: NOT EXECUTED — static validation only**

## Execution status — read this first

**I could not execute these migrations, and none of the results below come from a
running database.**

| Path | Blocked by |
|---|---|
| Local Supabase (`supabase start`) | Docker is not installed |
| Remote push (`supabase db push`) | Project is not linked — `LegacyProjectNotLinkedError`. Linking needs the project ref and database password |
| Direct connection | No local Postgres, no `pg` client |

Applying migrations to your production database is also not something I would do
unattended: it is a hard-to-reverse action on live data.

Everything below is **static validation** — reading the SQL against the schema it
builds. That is genuinely useful and it found a release blocker. It is not a
substitute for execution, and this release should not be considered verified
until the checks in "Verification steps" have been run against a real database.

---

## Blocker found

### `supabase db push` will FAIL against your existing database

Not on a fresh database — those 19 migrations apply cleanly in order. The
failure is specific to applying them to a database that **already contains the
objects but has no migration history**, which is the situation if the schema was
ever created by running SQL manually.

Three classes of failure, in the order they would be hit:

| Class | Count | Failure |
|---|---|---|
| `create policy` with no `drop policy if exists` | 67 across 5 files | `ERROR: policy "..." for table "..." already exists` |
| `create trigger` with no `drop trigger if exists` | 13 | `ERROR: trigger "..." already exists` |
| `create index` with no `if not exists` | 4 | `ERROR: relation "..." already exists` |

And one **hard column dependency** that cannot be resolved by ordering:

`20250106000000_academic_tasks.sql:31`
```sql
create index academic_tasks_linked_document_id_idx
  on public.academic_tasks(linked_document_id);
```

If `academic_tasks` already exists in the **simple-tasks** shape — which is what
your development database has — that column does not exist, and the statement
fails with `ERROR: column "linked_document_id" does not exist`. The
`create table if not exists` above it is a no-op, so the column is never
created.

### Recommended resolution — do not edit the migrations

The instinct is to make the old migrations idempotent. **I attempted that and it
was the wrong call:** a scripted rewrite across 67 policies corrupted the SQL
(duplicated table names, lost whitespace). I reverted it immediately and the
tree is clean. Rewriting applied migration history is risky and, here,
unnecessary.

The correct Supabase workflow is to reconcile history instead:

**Fresh database** — nothing special:
```bash
supabase link --project-ref <ref>
supabase db push
```

**Existing database with objects but no migration history** — mark the
historical migrations as already applied, then push only the new ones:
```bash
supabase link --project-ref <ref>
supabase migration list          # shows local vs remote state

# mark every migration up to and including 20260810 as applied
supabase migration repair --status applied 20250101000000
supabase migration repair --status applied 20250102000000
# ... through 20260810

supabase db push                 # applies only 20260811-20260814
```

Only the four new migrations then run, and all four are written to be
idempotent.

**Going forward**, every migration must use `drop policy if exists` before
`create policy`, `if not exists` on indexes, and `drop trigger if exists`. Nine
of the nineteen already follow this; the five oldest do not.

---

## Required migrations

### `20260811_fix_profiles_email_exposure.sql`

**Why required — security.** `public.profiles` stores email, full name,
institution and major behind a `USING (true)` SELECT policy. Any authenticated
account can read every user's row.

**If skipped:** a single signup enumerates the email address of every user on
the platform. This is a data breach, not a defect.

**Rollback:** re-create the permissive policy. There is no data change, so
rollback is a policy swap and instantaneous.

**Verification:**
```sql
select polname, pg_get_expr(polqual, polrelid) as using_expr
from pg_policy
where polrelid = 'public.profiles'::regclass and polcmd = 'r';
-- expect: "Users can view own profile" with (auth.uid() = id)
-- fail:   any policy whose using_expr is `true`
```
Behavioural check: as user A, `select * from profiles where id = '<user B id>'`
must return zero rows.

**Idempotent:** yes — `drop policy if exists` precedes the create.

---

### `20260812_reconcile_academic_tasks.sql`

**Why required — correctness.** Two migrations create `academic_tasks` with
incompatible shapes. On a fresh database the 2025 definition wins, carrying
`NOT NULL` on `due_at`, `type` and `priority`. The application never supplies
`type` or `priority`, and inserts `due_at = null` for tasks with no timer.

**If skipped:** **every task insert fails on a fresh database** with a not-null
violation. The Planner is completely non-functional on any new deployment. It
works in development only because that database already has the corrected shape.

**Rollback:** re-applying `NOT NULL` would fail against rows written since, so
rollback is forward-only in practice. It is non-destructive — legacy columns are
retained as nullable, no data is dropped — so reverting the application code
alone is safe.

**Verification:**
```sql
select column_name, is_nullable
from information_schema.columns
where table_name = 'academic_tasks'
  and column_name in ('due_at','type','priority','task_date','recurring',
                      'template_id','reminder_fired','done_on');
-- expect: task_date/recurring/reminder_fired present;
--         due_at, type, priority all is_nullable = YES
```
Behavioural check: insert a task with `due_at = null` and no `type`/`priority`.
It must succeed.

**Idempotent:** yes — guarded by `information_schema` lookups in DO blocks.

---

### `20260813_allow_quiz_results_output.sql`

**Why required — correctness.** `/api/quiz/[id]/results` writes
`action = 'quiz_results'` to `workspace_outputs`, but that value was never added
to the CHECK constraint.

**If skipped:** every quiz result write violates the constraint. The error is
caught and logged, so students still see their score, but **nothing is
persisted** — quiz history and any analytics built on it stay permanently empty.

**Rollback:** re-add the constraint without `'quiz_results'`. This fails if rows
with that action already exist, so delete them first:
`delete from workspace_outputs where action = 'quiz_results';`

**Verification:**
```sql
select pg_get_constraintdef(oid)
from pg_constraint
where conrelid = 'public.workspace_outputs'::regclass
  and conname = 'workspace_outputs_action_check';
-- expect: the list includes 'quiz_results'
```
Behavioural check: complete a quiz, then confirm a row exists with
`action = 'quiz_results'` for that document and user.

**Idempotent:** yes — `drop constraint if exists` precedes the add.

---

### `20260814_workspace_query_indexes.sql`

**Why required — performance only.** Three composite indexes matching the actual
query paths.

**If skipped:** nothing breaks. Notes are re-sorted on every workspace open and
progress lookups scan within a user's rows. Invisible at current scale;
degrades as note counts grow.

**Rollback:** `drop index` on the three names. No data impact.

**Verification:**
```sql
select indexname from pg_indexes
where schemaname = 'public'
  and indexname in ('workspace_notes_user_doc_updated_idx',
                    'document_annotations_user_doc_offset_idx',
                    'workspace_progress_user_doc_idx');
-- expect: 3 rows
```

**Idempotent:** yes — all three use `create index if not exists`.

---

## Static validation results

| Check | Result |
|---|---|
| Migration ordering | **Pass** — filenames sort into the intended dependency order; no forward references |
| Fresh-database application | **Pass by inspection** — all 19 apply cleanly in order |
| Existing-database application | **FAIL** — see Blocker above |
| Seed-data idempotency | **Pass** — every reference insert (`dashboard_templates`, `subject_catalog`, `subjects`, `storage.buckets`) carries `on conflict ... do nothing` |
| Constraint-name collisions | **Pass** — no duplicate constraint names across migrations |
| Index-name collisions | **Pass** — `academic_tasks_user_date_idx` is created twice but both use `if not exists` with the same definition |
| RLS coverage | **Pass** — 25/25 tables enable RLS |
| Policy coverage | **Pass** — no table has RLS enabled without policies |
| Backward compatibility | **Pass** — no migration drops a column or table; `20260812` retains legacy columns as nullable, so the previous application version continues to run against the new schema |
| Destructive statements | **None** — no `drop table`, no `drop column`, no `truncate` |

---

## Verification steps — to be run against the database

These have **not** been run. Each is copy-pasteable into the Supabase SQL editor.

### 1. Schema
```sql
select table_name, count(*) as columns
from information_schema.columns
where table_schema = 'public'
group by table_name order by table_name;
-- expect 25 tables
```

### 2. Indexes
```sql
select tablename, indexname from pg_indexes
where schemaname = 'public' order by tablename, indexname;
```

### 3. Constraints
```sql
select conrelid::regclass as table_name, conname, contype
from pg_constraint
where connamespace = 'public'::regnamespace and contype in ('c','u','f')
order by 1, 2;
```

### 4. Policies — the most important check
```sql
select c.relname as table_name, count(p.polname) as policies,
       bool_or(pg_get_expr(p.polqual, p.polrelid) = 'true') as has_permissive_read
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policy p on p.polrelid = c.oid
where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
group by c.relname order by c.relname;
```
Every table must have ≥1 policy. `has_permissive_read = true` is expected **only**
for `subjects`, `topics`, `subtopics`, `resource_tags`, `subject_catalog`,
`dashboard_templates` and `previous_papers`. Anywhere else is a finding.

```sql
-- every table must have RLS on
select c.relname from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity;
-- expect: zero rows
```

### 5. Seed compatibility
```sql
select 'dashboard_templates' t, count(*) from public.dashboard_templates
union all select 'subject_catalog', count(*) from public.subject_catalog
union all select 'subjects', count(*) from public.subjects
union all select 'buckets', count(*) from storage.buckets where id in ('vault','papers');
-- all must be non-zero; re-running migrations must not change these counts
```

### 6. Backward compatibility
Deploy the migrations **before** the application, then confirm the previous
version still works: list documents, open a workspace, create a task. All four
migrations are backward compatible by design, so the old build must keep running
against the new schema.

### 7. Cross-user isolation — the real proof
```bash
# after creating a test project and two confirmed users
TEST_SUPABASE_URL=... TEST_SUPABASE_ANON_KEY=... \
TEST_USER_A_EMAIL=... TEST_USER_A_PASSWORD=... \
TEST_USER_B_EMAIL=... TEST_USER_B_PASSWORD=... \
npm test
# expect 185 passing (64 unit + 121 RLS), 0 skipped
```

---

## Release recommendation

**Do not tag v0.2.0 yet.** Two conditions remain open:

1. **The four required migrations have not been applied or verified.** Until
   step 4 above passes on the target database, the `profiles` email exposure is
   still live in production.
2. **`db push` will fail against a database with existing objects and no
   migration history.** Use `supabase migration repair` as described, or start
   from a fresh database.

Once both are satisfied and the checks above pass, the release is deployable and
the tag can be created as described in
[RELEASE_NOTES.md](RELEASE_NOTES.md).
