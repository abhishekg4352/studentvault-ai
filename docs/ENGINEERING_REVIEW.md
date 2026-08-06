# Engineering Review

Repository-wide review of StudentVault AI. Every finding below was verified
against the codebase; counts are reproducible with the commands noted.

**Scope:** 37,749 lines across `src/`, 41 migrations-worth of schema, 40 API
routes, 25 Supabase tables.

---

## Executive summary

The platform's *foundations* are genuinely strong — stricter than most seed-stage
codebases. Strict TypeScript with 2 `any` in 37k lines, RLS on every table, no
service-role key, memoized contexts, balanced event listeners, no N+1 query
patterns, and a new API foundation with validation and rate limiting.

The problem is not the foundation. It is **accumulated duplication from merges**.

The single most important finding: **the project contains two parallel
implementations of two of its largest subsystems** — the dashboard and the
workspace — and in both cases the dead one was never removed. Roughly **3,800
lines (~10% of `src/`) are unreachable code**, including a single 1,817-line
component that nothing imports.

This is not cosmetic. Dead code is read during every review, matched by every
grep, and maintained by mistake. It is already causing real waste: during the
previous session I "fixed" a bug in `AttendanceStatusCard.tsx` — a file that is
never rendered. That fix had zero user-visible effect, and nothing in the
codebase signalled it.

The second theme is **conventions that exist but aren't adopted**. There is a
shared `EmptyState` component imported exactly **once**, a response helper used by
29 of 40 routes, and a route composer used by 1 of 40. The standards are correct;
the adoption gap is the debt.

Nothing here requires re-architecture. This is consolidation work.

---

## Scores

| Dimension | Score | Rationale |
|---|---|---|
| **Architecture** | **7/10** | Clean layering, server-only boundaries, module split, sound AI provider abstraction. Held back by two subsystems existing twice. |
| **Maintainability** | **5/10** | ~10% dead code, duplicate implementations, naming split that maps onto the dead/live divide, a 1,817-line component. |
| **Scalability** | **7/10** | Stateless, horizontally scalable, RLS-enforced, well indexed (13 indexes in smart_vault alone). Limited by per-instance rate limiting and 45 `select("*")` calls. |
| **Performance** | **5/10** | Zero code splitting (`next/dynamic` used 0 times), 267 kB first-load on `/papers`, one `next/image` in the entire app. |
| **Security** | **7/10** | Excellent model — RLS everywhere, no service-role key, ownership asserts, typed errors, no secret leakage. Undermined by 39/40 routes still unmetered and zero RLS tests. |
| **Developer Experience** | **6/10** | Strong docs, strict types, tests, zero lint warnings. Undermined by two response shapes and a hand-maintained "generated" types file. |
| **Technical Debt** | **4/10** | (10 = debt-free.) Dominated by duplication rather than bad code. |

**Weighted overall: 6.0/10** — a well-built product carrying a large, *cheaply
removable* amount of duplication.

---

## P0 — Critical

### P0-1 · Two dashboard implementations, one of them dead

**Problem.** `src/components/dashboard/` contains two complete generations. The
live one is the widget-registry system (`definition-view.tsx`,
`widget-registry.tsx`, kebab-case). The dead one is six PascalCase card
components. `dashboard/page.tsx` imports only `DashboardDefinitionView`.

Verified unreferenced (0 external imports each): `StudentLifeGuide.tsx` (1,817
lines), `AttendanceStatusCard.tsx`, `WeakTopicsCard.tsx`, `TodayFocusCard.tsx`,
`ContinueStudyingCard.tsx`, `StudyTasksCard.tsx`.

Note `today-focus.tsx` (live) and `TodayFocusCard.tsx` (dead) are the same concept
implemented twice.

**Impact.** ~2,400 lines that appear in every search, review, and refactor, and
which a future contributor will reasonably assume are load-bearing.

**Root cause.** A branch merge kept both generations; the superseded one was never
deleted because nothing failed when it was left behind.

**Risk.** High and already realised — a bug fix was applied to a dead file last
session and shipped no value.

**Solution.** Delete the six PascalCase components. Confirm each has zero
references, then remove. Nothing else changes.

**Effort.** 1–2 hours. **Priority:** P0.

### P0-2 · 39 of 40 routes remain unmetered

**Problem.** Only `/api/papers/generate` uses `createRoute` with a rate limit.
`/api/chat`, `/api/summarize`, `/api/workspace/[id]/chat`, the tutor stream and
quiz generation all call paid models with no ceiling.

**Impact.** Direct, uncapped financial exposure. A single loop against
`/api/chat` drains the provider budget.

**Root cause.** The foundation landed after the routes; migration is incomplete by
design, not by oversight.

**Risk.** Critical — this is the one issue that can cost real money today.

**Solution.** Migrate the **AI routes only** first (7 routes), which is where the
cost is. Non-AI routes can follow opportunistically.

**Effort.** 4–6 hours for the AI routes. **Priority:** P0.

### P0-3 · Zero RLS policy tests

**Problem.** Authorization is enforced *entirely* by database policies, and no
automated test verifies any of them.

**Impact.** A mis-written policy is a data breach, not a bug. The `profiles` email
exposure found earlier proves this class of error occurs here.

**Root cause.** Requires a test Supabase project with two users; never set up.

**Risk.** Critical. Highest-consequence untested surface in the product.

**Solution.** Test project + seeded users A and B; for every table, assert A reads
zero of B's rows across select/update/delete.

**Effort.** 1 day (mostly environment setup). **Priority:** P0.

---

## P1 — High

### P1-1 · ~~Two workspace implementations~~ — CORRECTED, finding was wrong

**This finding was incorrect and is retained for the record.**

`workspace-v2` is **not** a parallel implementation. `WorkspaceShell.tsx` imports
six components *from* legacy `components/workspace/` — `WorkspaceProvider`,
`WorkspaceHeader`, `SummaryTab`, `FlashcardsTab`, `QuestionsTab` and
`quiz/QuizTab`. v2 is a shell built **on top of** v1, not a replacement for it.

Acting on the original finding would have deleted live code and broken the
workspace. Only 6 of the directory's files were genuinely unreachable, and 4 of
those had v2 replacements (removed in Sprint Alpha); `TutorTab` and
`LearningHubTab` did not and were retained.

**Lesson:** file-level "0 external references" grep counts are not sufficient
evidence for deletion. Reachability must be computed **transitively from entry
points**, because a file can be referenced only by other dead files — or, as
here, a directory can look superseded while still being a live dependency of its
apparent successor.

### P1-2 · Hand-maintained "generated" types

`src/lib/supabase/types.ts` is 1,255 lines and maintained by hand despite reading
as generated output. It **already drifted** — it described the 2025
`academic_tasks` shape while the app used the 2026 one, and the mismatch was
papered over with `as never` casts, which is precisely what hid a production bug.

**Solution.** Generate it: `supabase gen types typescript > src/lib/supabase/types.ts`,
wired to a script so drift is impossible. **Effort:** 2–3 hours.

### P1-3 · `EmptyState` used once

`UI_GUIDELINES.md` mandates empty states everywhere; the shared component has
exactly **one** importer. Every other surface either inlines its own or omits the
state. **Effort:** 1 day. **Note:** this is the strongest argument *against* the
proposed 25-component design system — an existing shared component already goes
unused.

### P1-4 · Zero code splitting

`next/dynamic` appears 0 times. `/papers` ships 267 kB and `/workspace/[id]` 259 kB
on first load; heavy panels (SmartReader, mind map, papers hub) all load eagerly.
Students are on mobile. **Effort:** 4–6 hours.

### P1-5 · Two response shapes

`@/lib/response` returns `{ok, data}`; `@/lib/vault/ownership` returns
`{ok, ...data}`. 11 routes use neither. Clients cannot rely on one contract, and a
typed API client is impossible until this converges. **Effort:** 4 hours, but must
be done route-by-route with the consumer checked — this is a breaking change.

---

## P2 — Medium

| # | Issue | Evidence | Effort |
|---|---|---|---|
| P2-1 | Naming split | `components/dashboard/` mixes PascalCase and kebab-case; the split maps exactly onto dead vs live. Pick kebab-case, enforce in lint. | 2h |
| P2-2 | 45 × `select("*")` | Over-fetches every column including large `jsonb` (`tutor_sessions.messages` is capped at 1 MB). Narrow the hot paths. | 4h |
| P2-3 | 7 icon buttons lack `aria-label` | 15 `size="icon"` buttons, 8 labelled. Screen readers announce nothing. | 2h |
| P2-4 | Oversized modules | `dashboard/engine.ts` 778, `OnboardingWizard.tsx` 768, `papers-hub.tsx` 757, `pomodoro-timer.tsx` 748. Not urgent, but each is past comfortable review size. | 1–2d |
| P2-5 | Orphaned utilities | `lib/gemini.ts`, `lib/workspace/context-client.ts`, `shared/StudyStreaks.tsx`, `shared/PomodoroWidget.tsx`, `vault/VaultListClient.tsx` — all unreferenced. | 1h |
| P2-6 | `features.ts` is a stub | Hardcoded flags with `"..."` placeholder descriptions. Either make it real or delete it; a fake abstraction is worse than none. | 2h |
| P2-7 | `SUPABASE_SERVICE_ROLE_KEY` in `.env.example` | Documented but used nowhere. An unused service-role key in the template invites someone to reach for it and silently bypass all RLS. | 15m |

---

## P3 — Low

- Only 1 `React.memo` — acceptable given 98 `useMemo`/`useCallback` and memoized
  contexts; revisit only if profiling shows a problem. **Do not pre-optimise.**
- 1 `next/image` across the app — few images today; matters when Community lands.
- `PROJECT.md.md` doubled extension.
- 7 raw `console.*` calls bypass `lib/logger.ts`.

---

## What is genuinely healthy

Worth recording so future work doesn't "fix" it:

- **No memory leaks found.** Every `setInterval` is paired with `clearInterval`
  (5 files, balanced); `addEventListener`/`removeEventListener` balanced 11/11.
- **All three contexts memoize their value** — no rerender storms.
- **No N+1 queries** — no `await supabase` inside a loop in `src/lib/`.
- **No circular dependency problems** surfaced by the build.
- **State management is correctly sized** — 3 contexts, no Zustand. Do not add a
  global store; nothing needs one.
- Strict TypeScript with 2 `any` in 37,749 lines.
- Indexes present across all migrations.

---

## Technical roadmap

Sequenced so each sprint is independently shippable and lowers risk before the
next begins.

### Sprint Alpha — Delete the duplication ✅ COMPLETE

Delivered in 4 commits. 20 files, 2,137 lines removed; unreachable code cut 42%
(5,092 → 2,935 lines). Typecheck, lint, 28 tests and build verified green after
every commit. No functional, UI, API or database changes.

Scope was narrowed during execution: incomplete product features, shared hooks,
utilities and shared types were **retained** rather than deleted, and are tracked
in `FUTURE_INTEGRATION.md`. Only superseded duplicates with a verified live
replacement were removed.

<details>
<summary>Original plan</summary>


**Objective.** Remove ~3,800 lines of dead code so every later sprint operates on
a smaller, honest surface.

**Tasks.** P0-1 (dashboard), P1-1 (workspace), P2-5 (orphaned utilities), P2-1
(naming convention + lint rule), P2-7 (service-role key).

**Dependencies.** None. This is why it goes first.

**Outcome.** ~10% smaller codebase, one implementation per subsystem, searches
that return only live code.

</details>

### Sprint Beta — Close the money and authorization gaps *(3–4 days)*

**Objective.** Eliminate the two issues that can cause real-world loss.

**Tasks.** P0-2 (rate-limit the 7 AI routes via `createRoute`), P0-3 (RLS test
suite), shared rate-limit store so the ceiling is real rather than per-instance.

**Dependencies.** Alpha (don't migrate routes that are about to be deleted).
Requires a test Supabase project — **provision this during Alpha**.

**Outcome.** Capped AI spend, authorization verified by CI.

### Sprint Gamma — Contract and type integrity *(2–3 days)*

**Objective.** One API contract, one source of schema truth.

**Tasks.** P1-2 (generate `types.ts`, add drift check), P1-5 (converge response
shapes, consumer by consumer), remaining `createRoute` migrations.

**Dependencies.** Beta — the AI routes are already migrated, so this is the tail.

**Outcome.** Impossible for types to drift from the database. A typed API client
becomes viable.

### Sprint Delta — Performance and polish *(3–4 days)*

**Objective.** Make it fast and accessible on a student's phone.

**Tasks.** P1-4 (dynamic imports for heavy panels), P1-3 (adopt `EmptyState`
everywhere), P2-3 (aria-labels), P2-2 (narrow hot-path selects), P2-4 (split the
largest modules), P2-6 (decide on `features.ts`).

**Dependencies.** Alpha (no point splitting components that get deleted).

**Outcome.** Materially smaller bundles, WCAG-compliant controls, consistent
empty states.

---

## Explicitly not recommended

Per the "no speculative architecture" constraint, and justified by evidence:

- **A larger design system.** `EmptyState` has one importer. Adoption, not
  inventory, is the constraint.
- **A global state library.** 3 memoized contexts are sufficient; nothing in the
  codebase needs cross-tree shared state.
- **Broad `React.memo`.** No profiling evidence of a rerender problem.
- **Background jobs, queues, RBAC, audit logs, search/recommendation engines.**
  No current requirement pulls them.
- **Micro-services or any re-architecture.** The layering is sound.
