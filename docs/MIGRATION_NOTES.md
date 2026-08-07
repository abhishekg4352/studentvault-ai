# Migration Notes

Everything an operator needs to deploy this release, and everything a developer
needs to understand what changed underneath them.

## Database

19 migrations, applied in filename order:

```bash
npx supabase db push
```

### Must be applied — three fix real defects

| Migration | Effect |
|---|---|
| `20260811_fix_profiles_email_exposure` | **Security.** Scopes the `profiles` SELECT policy to the owner. Without it, any authenticated account can read every user's email. |
| `20260812_reconcile_academic_tasks` | **Correctness.** Converges the two conflicting `academic_tasks` definitions. Without it, **every task insert fails on a fresh database**. |
| `20260813_allow_quiz_results_output` | **Correctness.** Permits `action = 'quiz_results'`. Without it, quiz results are never persisted. |
| `20260814_workspace_query_indexes` | Performance only — three composite indexes. Safe to apply any time. |

All four are idempotent and non-destructive. `20260812` keeps legacy columns as
nullable rather than dropping them, so no data is lost.

### Verify against a fresh database

The `academic_tasks` defect was invisible on the development database because it
already had the corrected shape. **Always test migrations against a clean
database**, not just an existing one — this class of bug only appears there.

## Breaking API change

**`/api/documents/*` response shape**, migrated in a single commit.

| | Before | After |
|---|---|---|
| Rename | `{ ok, document }` | `{ ok, data: { document } }` |
| Star | `{ ok, is_starred }` | `{ ok, data: { is_starred } }` |
| Delete | `{ ok, deleted }` | `{ ok, data: { deleted } }` |

**Consumers migrated in the same commit:** both call sites in
`src/components/vault/useVaultRowActions.ts`. `/download` returns the file, not
JSON, and was unaffected. Error handling reads `body.error`, identical in both
shapes.

**External integrations:** none. No public API, no third-party consumers, no
mobile client. Nothing outside this repository depends on the old shape.

**Rollback:** revert the single commit — routes and consumers move together, so
the repository is never partially migrated.

## Non-breaking API changes

- **`meta` added** to the response envelope. Optional and additive; existing
  clients ignore it.
- **Several POSTs now return 201** instead of 200. Verified safe — every client
  branches on `res.ok` or `json.ok`, none inspects the status code.
- **404 replaces 403** for resources the caller cannot reach. Clients display
  the error message, which is unchanged in shape.
- **New SSE chunk type `notice`**, emitted when a long conversation is trimmed.
  `AIChatPanel` renders it; other consumers ignore unknown chunk types safely.

## Behavioural changes

**Long conversations are trimmed, not rejected.** Previously a transcript over
50 messages would have been refused. It is now windowed: system messages are
preserved, the oldest turns are summarised into a memory block, and the user is
told. Nothing is discarded silently.

**Multi-document chat raised from 10 to 20 documents**, enforced in both the
request schema and the picker UI.

**Rate limiting is now active.** Legitimate use is well below the ceilings, but
automated or scripted traffic that previously succeeded will now receive 429
with `Retry-After`.

## Environment

No new required variables. Optional, for the gated RLS suite:

```
TEST_SUPABASE_URL=
TEST_SUPABASE_ANON_KEY=
TEST_USER_A_EMAIL=
TEST_USER_A_PASSWORD=
TEST_USER_B_EMAIL=
TEST_USER_B_PASSWORD=
```

Without these the suite skips with setup instructions rather than failing.

**Confirm `SUPABASE_SERVICE_ROLE_KEY` is not set in the application
environment.** It appears in `.env.example` but is used nowhere; setting it
would allow future code to bypass every RLS policy.

## Deployment order

1. Apply migrations (`npx supabase db push`) — safe before the deploy; all are
   backward compatible with the current code.
2. Deploy the application.
3. Confirm `NODE_ENV=production` so the four debug routes return 403.
4. Smoke test: upload, workspace chat, quiz, task creation.

## Rollback

No migration is destructive, so a code rollback is sufficient — the schema
remains compatible with the previous release. The one exception to review first
is `20260811`, which tightens the `profiles` policy; the old code also only ever
read the caller's own profile, so a rollback stays functional.
