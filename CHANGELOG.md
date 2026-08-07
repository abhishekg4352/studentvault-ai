# Changelog

All notable changes to StudentVault AI are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Nothing yet.

## [0.2.0] — Platform Hardening

First tagged release. No user-facing features; this release is foundation
work. See [docs/RELEASE_NOTES.md](docs/RELEASE_NOTES.md) and
[docs/MIGRATION_NOTES.md](docs/MIGRATION_NOTES.md).

### Breaking

- **`/api/documents/*` response shape** changed from `{ ok, ...data }` to the
  standard `{ ok, data }`. Both consumers were migrated in the same commit and
  no external integrations exist, so no action is required by callers inside
  this repository.

### Added

- **API pipeline.** All 36 eligible routes run through `createRoute`, which
  applies authentication, rate limiting, zod validation and error handling.
  There is no `auth: false` option, so a route cannot silently ship
  unauthenticated; the four `/api/debug/*` diagnostics are documented
  exceptions that return 403 in production.
- **Rate limiting** on every route, with all 10 paid AI endpoints on the tight
  bucket. Behind a `RateLimitStore` interface; the default store is in-memory
  and therefore per-instance.
- **Ownership layer** — `assertOwner`, `assertDocumentOwner`,
  `assertOwnedDocument`, `assertResourceAccess`, `assertResourceOwner`.
  Access and ownership are deliberately distinct.
- **Domain services** — `canComment`, `canAccessResource`, `prepareTranscript`.
  Business rules moved out of route handlers so REST, server actions and future
  jobs enforce them identically.
- **Product limits** in `src/config/product-limits.ts`, tier-aware, with
  `resolveProductLimits(context)` as the policy-engine seam.
- **Conversation windowing** — long conversations are trimmed rather than
  rejected, with dropped turns summarised into a memory block and the user
  always notified.
- **121 gated RLS tests** across 22 tables, plus 64 passing unit tests.
- **Documentation** — architecture snapshot, ER diagram, engineering metrics,
  security summary, known issues, migration notes, product limits, and the
  Sprint Alpha/Beta reviews.

### Fixed

- **Quiz results were never persisted.** The route wrote an `action` value the
  CHECK constraint forbade, with an `ON CONFLICT` target matching no unique
  constraint. Both errors were swallowed, so students saw scores while quiz
  history stayed empty.
- **Every workspace delete reported success regardless of outcome.** Postgres
  reports no error when a DELETE matches nothing, so all four endpoints
  returned `true` and their "not found" branches were unreachable — optimistic
  UI dropped items that still existed.
- **Workspace progress accepted out-of-range values**, writing a
  `confidenceScore` of `-5` or `10000` straight to the database.
- **`/api/workspace/[id]`** generated summaries, notes, questions and flashcards
  with no rate limit.
- **`Retry-After` was silently dropped on 429 responses.**

### Security

- **`profiles` email exposure closed.** A `USING (true)` SELECT policy let any
  authenticated account read every user's email, name and institution.
- Provider errors are no longer returned to clients; nine routes surfaced raw
  upstream messages that can carry endpoints and quota details.
- **404 replaces 403** for resources the caller cannot reach, so ids are not
  enumerable.
- **Prompt boundary hardening** — the user-controlled document name was
  interpolated into the prompt delimiter, so a crafted filename could escape it.
  Shared resources place another user's filename into the reader's prompt.
- SSRF guard on `/api/vault/links` moved into the schema; `/api/chat/provider`
  now requires authentication; `/api/test-groq` gated to non-production.
- Unbounded inputs bounded: multi-document prompts, chat transcripts, and note,
  comment and annotation bodies.

### Performance

- Three composite indexes matching real query paths.
- Parallelised independent reads in multi-document chat and view tracking.
- Removed a redundant round trip in session deletion.

### Removed

- ~2,100 lines of superseded implementations (legacy dashboard cards, vault list
  UI, workspace tabs, a duplicate chat container in the API folder).
  Incomplete features were deliberately retained — see
  [docs/FUTURE_INTEGRATION.md](docs/FUTURE_INTEGRATION.md).
- Four inlined Supabase clients and two competing `jsonOk` implementations.

### Known issues

Two need a product decision: the upload size inconsistency (app permits 200 MB,
bucket caps at 100 MB) and the absence of minor/consent state. The RLS suite
has not yet been executed against a database. Full list in
[docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).

---

## Pre-0.2.0 detail

Retained for reference; all of the following is included in 0.2.0.

### Added

- **API foundation (`src/lib/api/`).** `createRoute` composes authentication,
  rate limiting, zod validation and error handling so no route can ship missing
  one of them. Handlers throw typed `ApiError`s; anything unexpected is logged
  and returned as a generic 500 so internals never reach the client. Unified
  ownership assertion (`assertOwner` / `assertDocumentOwner`) replaces the two
  competing helpers and reuses the caller's Supabase client instead of
  constructing its own.
- **Rate limiting.** Fixed-window limiter behind a `RateLimitStore` interface,
  with presets (`ai`, `upload`, `standard`). The default store is in-memory and
  therefore per-instance; swap in Redis or Postgres for a hard ceiling.
- **Test infrastructure.** Vitest with `npm test` / `npm run test:watch`, plus a
  `typecheck` script. 28 tests covering the rate limiter and the task
  date/recurrence maths (local time, DST transitions, leap years).

- **Student profile and onboarding** — education level, class, board, stream,
  degree, competitive exam and career goal, with a guided onboarding wizard and
  role resolution.
- **Adaptive dashboard** — widget templates per education level, focus items from
  due tasks, weak topics from quiz accuracy, attendance status, recommendations,
  study sessions and subject grid.
- **Smart resource vault** — resources with a subject/topic/subtopic taxonomy,
  bookmarks, view history, per-resource progress and AI analysis.
- **Workspace v2** — panel-based shell replacing the tab layout: smart reader, AI
  chat, notes, comments, annotations, outline, mind map, progress and
  multi-document sessions.
- **Academic tasks** — due dates, recurrence and reminders, feeding the dashboard's
  focus list.
- **AI paper generation** — practice papers from vault documents, with saved papers
  and soft-delete/restore.
- **OpenAI provider and fallback chain** — `FallbackProvider` walks configured
  providers (Groq → Ollama → OpenAI → OmniRoute), advancing only when a provider
  fails before emitting tokens.
- **Quiz completion and results**, plus a shared `getTutorUserId()` auth helper for
  tutor routes.
- **Documentation** — `CLAUDE.md`, `CONTRIBUTING.md`, this changelog, and
  `docs/`: product vision, roadmap, architecture, database, API, UI guidelines,
  design system, coding standards, security and testing.
- `Progress` gains an optional `indicatorClassName`.

### Fixed

- **Profiles email exposure (security).** `public.profiles` — email, full name,
  institution, major — had a `USING (true)` SELECT policy, so any authenticated
  account could read every user's email. SELECT is now scoped to the owner
  (`20260811_fix_profiles_email_exposure.sql`). The application only ever read the
  caller's own profile, so the change is behaviour-preserving.
- **Unauthenticated AI endpoint (security).** `/api/test-groq` spent Groq credits on
  every unauthenticated GET; it now carries the same `NODE_ENV` guard as the other
  debug routes.
- **`/api/papers/generate` was unmetered and leaked provider errors.** The most
  expensive endpoint in the product had no rate limit, so a single script could
  drain the AI budget; it now uses `RATE_LIMITS.ai`. Raw provider errors — which
  can carry endpoint and quota details — were returned to the client and are now
  logged server-side behind a generic message. Its 25 lines of hand-rolled
  validation are replaced by a zod schema.
- **Every task insert failed on a fresh database.** `academic_tasks` is created by
  two migrations with incompatible shapes. On a fresh database the older definition
  wins, carrying NOT NULL constraints the simple-tasks model doesn't satisfy:
  `due_at` (null whenever a task has no timer), plus `type` and `priority`, which
  the application never supplies. Existing databases already had the newer shape, so
  the breakage was invisible in development. `20260812_reconcile_academic_tasks.sql`
  converges any database onto the canonical shape, idempotently and without data
  loss. `src/lib/supabase/types.ts` was corrected and the `as never` casts that hid
  the mismatch from the compiler were removed.
- **Timer-less tasks appeared decades overdue on the dashboard.** `due_at` is
  nullable, and `new Date(null)` resolves to 1970; the dashboard now falls back to
  the end of the task's scheduled day. It also referenced a `course` column that
  isn't part of the canonical schema.
- **AI provider init cached its own rejection.** A failed first initialisation was
  replayed to every later caller, leaving AI dead until a server restart even after
  the configuration was corrected.
- **Attendance risk indicator never rendered.** The card computed a red/green colour
  that had no way to reach the progress indicator, so the at-risk state was
  invisible.
- Removed dead code (`chapterNodes`, `oneWeekFromNow`, unused imports) and a missing
  hook dependency; lint is at zero warnings.

### Security

- `_desktop-env-backup/` (which contains a copy of `.env.local`) and
  `.codex-next-dev*.log` are now gitignored.

### Known issues at the time

Superseded by the 0.2.0 list above; retained to show what was outstanding
mid-sprint.

- `student_profile` is a mutable snapshot with no history, and records no date of
  birth or consent state — **still open**, see
  [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md).
- ~~Two workspace implementations coexist~~ — resolved in Sprint Alpha: the
  legacy directory turned out to be a live dependency of `workspace-v2`, not a
  parallel implementation, so only the six genuinely unreachable files were
  removed.
- ~~No automated test suite~~ — resolved: Vitest with 64 passing tests and 121
  gated RLS tests.
