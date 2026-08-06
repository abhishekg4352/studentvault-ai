# Changelog

All notable changes to StudentVault AI are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); this
project has not yet cut a versioned release.

## [Unreleased]

### Added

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

- **`academic_tasks` is defined twice with incompatible schemas.** Migration order
  means the older definition wins and the newer one silently no-ops, so the columns
  the Planner code depends on (`task_date`, `recurring`, `template_id`,
  `reminder_fired`, `done_on`) are never created. **The Planner module is broken on
  any fresh database.** See `docs/DATABASE.md`.
- `student_profile` is a mutable snapshot with no history, and records no date of
  birth or consent state. See `docs/SECURITY.md` and `docs/ROADMAP.md`.
- Two workspace implementations coexist; the legacy one is not yet removed.
- No automated test suite. See `docs/TESTING.md`.
