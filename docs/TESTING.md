# Testing

## Current state

**There is no test framework installed.** No jest, vitest, playwright, or cypress;
no `test` script. This is the largest quality gap in the project and it is tracked
as blocking work in `ROADMAP.md`.

Until it is closed, never describe code as "tested". The honest phrasing is
"typechecks, lints, and builds clean" — which is a much weaker claim.

## What we have today

```bash
npx tsc --noEmit     # types
npx next lint        # zero warnings required
npm run build        # catches prerender/runtime issues the compiler misses
```

These catch real breakage — a clean build genuinely rules out a large class of
defects — but they cannot catch wrong behaviour: a bad score calculation, a broken
RLS policy, a fallback chain that skips a provider.

## Proposed stack

| Layer | Tool | Scope |
|---|---|---|
| Unit | **Vitest** | Pure logic in `src/lib/` — quiz scoring, difficulty planning, outline parsing, date/recurrence maths |
| Component | **Vitest + Testing Library** | The four UI states, accessibility roles |
| E2E | **Playwright** | Signup → onboarding → upload → workspace → quiz |
| Database | **pgTAP** or seeded integration tests | RLS policies |

Vitest over Jest: native ESM and TypeScript, far less configuration with Next 15.

## Priority order

1. **RLS policy tests.** Authorization is entirely enforced by database policies. A
   policy regression is a data breach, and nothing currently guards against one.
   The test is simple and high value: as user A, attempt to read user B's rows in
   every table and assert zero results.
2. **Pure logic in `src/lib/`.** No mocking needed, immediate value — quiz scoring,
   difficulty planning, attendance maths, task recurrence.
3. **Provider fallback.** Assert the chain advances when a provider fails before
   emitting tokens, rethrows once tokens have streamed, and that a failed init
   isn't cached.
4. **One E2E happy path**, to catch integration breakage.
5. Component tests for the four states.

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
