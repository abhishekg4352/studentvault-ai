# Testing

## Current state

**Vitest is installed** and covers pure logic. There is no component, E2E, or
database-level testing yet.

```bash
npm test           # vitest run
npm run test:watch # vitest
npm run typecheck  # tsc --noEmit
npx next lint      # zero warnings required
npm run build      # catches prerender/runtime issues the compiler misses
```

Test files live beside the code as `*.test.ts`. Config is `vitest.config.ts`,
which maps the `@/` alias and stubs the `server-only` package so server modules
can be imported directly.

### Covered today

| Area | File |
|---|---|
| Rate limiting — limits, windows, per-key isolation, expiry | `src/lib/api/rate-limit.test.ts` |
| Task date/recurrence maths — local time, DST, leap years | `src/lib/tasks/types.test.ts` |

A clean typecheck, lint, and build rule out a large class of breakage, but they
cannot catch wrong behaviour — a bad score calculation, a broken RLS policy, a
fallback chain that skips a provider. That is what the suite is for.

## Remaining gaps, in priority order

| Layer | Tool | Scope |
|---|---|---|
| Database | seeded integration tests or pgTAP | **RLS policies — highest priority** |
| Unit | Vitest | Quiz scoring, difficulty planning, outline parsing |
| Component | Vitest + Testing Library | The four UI states, accessibility roles |
| E2E | Playwright | Signup → onboarding → upload → workspace → quiz |

1. **RLS policy tests.** Authorization is enforced *entirely* by database
   policies, so a policy regression is a data breach and nothing currently
   guards against one. The test is simple and high value: as user A, attempt to
   read user B's rows in every table and assert zero results. This needs a test
   Supabase project, which is why it is not done yet.
2. **Provider fallback.** Assert the chain advances when a provider fails before
   emitting tokens, rethrows once tokens have streamed, and that a failed init
   isn't cached.
3. **Route validation.** Assert each zod schema rejects the payloads it should.
4. One E2E happy path, then component tests for the four states.

## What to test

- Business rules and edge cases: empty input, boundaries, division by zero
  (`totalClasses = 0`), timezone-sensitive dates.
- Ownership: every `[id]` route must 404 for a non-owner.
- Error paths, not just happy paths.

## What not to test

- Third-party libraries and Radix primitives.
- Implementation details — test behaviour, not internals.
- Exact AI output. Assert shape, length limits, and parse success; never that the
  model returned particular prose.

## Manual verification checklist

Until automation exists, verify by hand before merging — and say plainly what you
did and did not check:

- [ ] Typecheck, lint, build all clean
- [ ] Happy path exercised in the running app
- [ ] Loading, empty, and error states each forced
- [ ] Light and dark mode
- [ ] 375 / 768 / 1280 widths
- [ ] Keyboard-only navigation
- [ ] Signed in as a second user — confirm no cross-user data is visible
- [ ] Migrations applied to a **fresh** database, not just an existing one

That last item is not hypothetical: the `academic_tasks` conflict documented in
`DATABASE.md` only manifests on a fresh database.
