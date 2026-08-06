# Changelog

All notable changes to StudentVault AI are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this
project has not yet cut a versioned release.

## [Unreleased]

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

### Known issues

- `student_profile` is a mutable snapshot with no history, and records no date of
  birth or consent state. See `docs/SECURITY.md` and `docs/ROADMAP.md`.
- Two workspace implementations coexist; the legacy one is not yet removed.
- No automated test suite. See `docs/TESTING.md`.
