# Release Notes — v0.2.0

**Platform Hardening**

First tagged release. Sprints Alpha and Beta took the codebase from a working
prototype to a platform with one enforced path for every request.

No user-facing features were added. Everything here is foundation: the work that
makes feature development safe.

## Highlights

**One pipeline for every request.** All 36 eligible API routes run through
`createRoute`, which applies authentication, rate limiting, schema validation
and error handling. A route cannot ship missing one of them — there is no
`auth: false` option, so a public route is one that visibly does not use the
wrapper. The four exceptions are dev-only diagnostics that return 403 in
production.

**Your AI budget now has a ceiling.** All 10 paid endpoints are rate limited.
Before this release, one loop against `/api/chat` would have drained the
provider budget with no limit at all.

**Five real defects fixed**, each hidden by hand-rolled code the migration
replaced — most significantly that **quiz results had never once been
persisted**, and that **every workspace delete reported success whether or not
it deleted anything**.

**A security model that can be verified.** Authorization is enforced entirely by
Postgres RLS with no service-role key anywhere. 121 cross-user isolation tests
are written and waiting on a test database.

**~2,100 lines of superseded code removed** in Sprint Alpha, with incomplete
features deliberately retained rather than deleted.

## Security

- `profiles` email exposure closed — any signed-up account could previously read
  every user's email address
- All paid AI endpoints rate limited
- Provider errors no longer returned to clients
- 404 replaces 403 for foreign resources, so ids are not enumerable
- Prompt boundary hardening against filename-based injection
- SSRF guard on link import; `/api/chat/provider` now authenticated

Full detail in [SECURITY_SUMMARY.md](SECURITY_SUMMARY.md).

## Defects fixed

1. Quiz results were never saved — a forbidden `action` value plus a mismatched
   `ON CONFLICT` target, both errors swallowed
2. All four workspace delete endpoints returned success even when nothing was
   deleted, making optimistic UI drop items that still existed
3. Workspace progress accepted out-of-range values into the database
4. `/api/workspace/[id]` — a paid AI route running entirely unmetered
5. `Retry-After` silently dropped on 429 responses
6. Task inserts failed on any fresh database (conflicting migrations)
7. AI provider init cached its own rejection, leaving AI dead until restart

## Breaking changes

**`/api/documents/*` response shape** — `{ ok, ...data }` → `{ ok, data }`.
Both consumers were migrated in the same commit; no external integrations
exist. See [MIGRATION_NOTES.md](MIGRATION_NOTES.md).

## Behavioural changes

- **Long conversations are trimmed, not rejected.** Oldest turns are summarised
  into a memory block and the user is notified. Context is never discarded
  silently.
- **Multi-document chat raised from 10 to 20 documents.**
- **Rate limiting is active** — scripted traffic that previously succeeded now
  receives 429 with `Retry-After`.

## Upgrade

```bash
npx supabase db push   # 19 migrations; three fix real defects
npm run build
```

Three migrations are required, not optional: without them, email exposure
remains open, task inserts fail on fresh databases, and quiz results are never
saved.

## Known issues

Two need a product decision: the **upload size inconsistency** (app permits
200 MB, bucket caps at 100 MB) and **minor/consent state**, which is absent and
blocks analytics, gamification and any parent portal.

Full list in [KNOWN_ISSUES.md](KNOWN_ISSUES.md).

---

# Release tag recommendation

## `v0.2.0`

```bash
git checkout main
git merge --ff-only chore/consolidate-merged-work
git tag -a v0.2.0 -m "v0.2.0 — Platform Hardening

API pipeline across all eligible routes, rate limiting on every paid AI
endpoint, RLS test suite, and five defects fixed.

Breaking: /api/documents/* response shape; all consumers migrated."
git push origin main --tags
```

Then set `"version": "0.2.0"` in `package.json`.

### Why `v0.2.0`

- **Not `v0.1.0`** — `package.json` already claims 0.1.0, and this is
  substantially beyond the initial state.
- **Not `v1.0.0`** — 1.0 signals API stability. There is a breaking change in
  this very release, `types.ts` is hand-maintained, and the RLS suite has never
  executed. Claiming 1.0 now would be a promise the codebase cannot keep.
- **A minor bump is correct for 0.x.** Under semver, breaking changes are
  expected below 1.0, and the minor position is the right signal for a release
  that reshapes the platform without changing the product.

### Before tagging

- [ ] Merge `chore/consolidate-merged-work` into `main` (38 commits, fast-forward)
- [ ] Apply all 19 migrations to production
- [ ] Confirm `NODE_ENV=production`
- [ ] Confirm `SUPABASE_SERVICE_ROLE_KEY` is unset in the app environment
- [ ] Run `npm run typecheck && npx next lint && npm test && npm run build`

### Path to `v1.0.0`

1. RLS suite executed against a real database — authorization proven, not argued
2. Shared rate-limit store — a hard ceiling rather than a soft one
3. `types.ts` generated with a CI drift check
4. Component and E2E coverage
5. Student Profile v2 with age and consent

Until at least the first three are done, `0.x` is the honest version.
