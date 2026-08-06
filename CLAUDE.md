# StudentVault AI

## What this product is

StudentVault AI is an **AI-powered lifelong learning operating system** — not a PDF
store, not a note app, not an LMS.

One account follows a user from Class 6 → Class 12 → competitive exams (JEE/NEET) →
college → placements → working professional. The platform adapts to the user instead
of the user switching platforms.

Everything is personalised from the student's profile: dashboard, tutor, resources,
planner, workspace, recommendations, analytics.

**Build like a startup building the next billion-dollar education platform, not like
someone shipping a college project.** Prioritise scalability, maintainability,
performance, security, DX, UX, code quality, and architecture — in that spirit, never
trading architecture for short-term speed.

## Commands

```bash
npm run dev            # next dev
npm run build          # next build
npx tsc --noEmit       # typecheck (no dedicated script yet)
npx next lint          # lint — must stay at zero warnings
npx supabase db push   # apply migrations in supabase/migrations/
```

There is **no test framework installed** (no jest/vitest/playwright). Do not claim
code is "tested" — verify with typecheck, lint, build, and manual runs. Adding test
infrastructure is open technical debt.

## Security model — read before touching data access

This is the most important section in this file.

**Supabase Row Level Security is the only authorization layer.** There is no
service-role key anywhere in `src/`, and there must never be one without explicit
review — it bypasses RLS entirely and would silently void every policy below.

Rules:

1. **Every new table must `enable row level security` and ship owner-scoped policies
   in the same migration.** A table without policies is either wide open or fully
   locked — both are bugs.
2. `using (true)` is allowed **only** for deliberately shared reference data
   (subject catalog, subject/topic/subtopic taxonomy, resource tags, community
   papers hub). Never for anything holding user PII.
3. Application code must still filter by the owner (`.eq("user_id", user.id)`).
   RLS is the backstop, not the plan. Several helpers in `src/lib/tutor/session-store.ts`
   currently rely on RLS alone — treat that as debt, not a pattern to copy.
4. Storage buckets: `vault` is owner-scoped by folder (`{uid}/...`); `papers` is
   readable by any authenticated user by design (community hub).
5. API routes that take an `[id]` must assert ownership explicitly. Follow
   `src/lib/vault/ownership.ts` (`authenticateVaultRequest` + `assertDocumentOwner`)
   — see `src/app/api/documents/[id]/download/route.ts` for the reference shape.
6. Debug/diagnostic routes must be gated with `process.env.NODE_ENV === "production"`
   and never spend AI credits while unauthenticated.

### Minors and consent

The product targets students from Class 6, meaning **users under 13**. India's DPDP
Act and COPPA impose real constraints on children's data — parental consent,
restrictions on behavioural tracking and targeted recommendations. Age and consent
state are first-class domain concerns, not a later retrofit. Raise this whenever a
feature involves analytics, gamification, recommendations, marketplace, or profile
data.

## Tech stack

- **Next.js 15** App Router, **TypeScript strict** (`strict: true`; `any` is banned —
  currently 2 occurrences in the whole tree, keep it that way)
- **Supabase** — Postgres, Auth, Storage
- **Tailwind CSS**, **shadcn/ui**, **Framer Motion**, **Lucide** icons
- State: prefer **React Context**. Reach for Zustand only when genuinely necessary.

## Architecture rules

Never mix responsibilities. Keep these layers separate:

| Layer | Location |
|---|---|
| UI components | `src/components/<module>/` |
| Business logic | `src/lib/<module>/` |
| Database access | `src/lib/<module>/` (server-only) |
| AI services | `src/lib/ai/` |
| API routes | `src/app/api/` |
| Types | `src/types/`, `src/lib/supabase/types.ts` |
| Hooks | `src/hooks/` |
| Migrations | `supabase/migrations/` |

- Follow SOLID and Clean Architecture; apply DDD where it fits.
- Organise by **module**, not by random page.
- Reusable components, hooks, services, utilities. Never duplicate logic.
- Never hardcode data — everything is database-driven.
- Mark server-only modules with `import "server-only"`.

### Modules

Authentication · Student Profile · Dashboard · Resource Vault · AI Workspace ·
AI Tutor · Planner · Analytics · Community · Marketplace · Placement Hub

Each should be independent and reusable.

### AI provider layer

`getProvider()` in `src/lib/ai/providers/index.ts` returns a single provider or a
`FallbackProvider` chain (Groq → Ollama → OpenAI → OmniRoute), overridable with
`AI_PROVIDER`. Fallback only advances if a provider fails *before* streaming any
tokens — a half-sent stream cannot be restarted transparently. Never cache a rejected
init promise.

## UI design system

Premium feel, inspired by Apple, Linear, Notion, Raycast, Vercel.

Glassmorphism · rounded corners · beautiful shadows · smooth animations · consistent
spacing · responsive · **dark mode first** · minimal · elegant · fast · modern.

## Feature workflow — do not skip steps

When asked to **build** anything, never write code first. Deliver the plan and get
approval, covering:

1. Feature overview
2. Architecture
3. Database changes
4. API design
5. Folder structure
6. Reusable components
7. Potential risks
8. Scalability considerations
9. Implementation plan

Then: implement → review → optimise → document.

## Quality checklist

Every feature must have dark mode, responsiveness, accessibility, loading states,
empty states, error states, skeleton loaders, proper animations — and be production
ready.

After implementing, review performance, security, scalability, duplication,
maintainability, UI consistency, accessibility, potential bugs, and future
improvements.

## Documentation

Root: `CLAUDE.md` (this file), `CONTRIBUTING.md`, `CHANGELOG.md`.

In `docs/`: `PRODUCT_VISION.md`, `ROADMAP.md`, `ARCHITECTURE.md`, `DATABASE.md`,
`API.md`, `UI_GUIDELINES.md`, `DESIGN_SYSTEM.md`, `CODING_STANDARDS.md`,
`SECURITY.md`, `TESTING.md`, plus ADRs in `docs/adr/`.

Read `docs/SECURITY.md` before touching data access. Keep docs current with the
change that affects them, add a `CHANGELOG.md` entry, and write an ADR for every
significant architectural decision.

## Known technical debt

- **P0 — `academic_tasks` is defined twice with incompatible schemas.**
  `20250106000000_academic_tasks.sql` and `20260804_simple_tasks.sql` both create
  it. Migration order means the older one wins and the newer `if not exists` silently
  no-ops, so `task_date`, `recurring`, `template_id`, `reminder_fired` and `done_on`
  — all used by `src/components/tasks/` — are never created. **The Planner module is
  broken on any fresh database.** Must be resolved before deploying.
- **Duplicate workspace implementations.** `src/components/workspace/` (legacy, 9 of
  15 files have no external references) coexists with `src/components/workspace-v2/`
  (wired into `src/app/(app)/workspace/[id]/page.tsx`). Consolidate; don't extend the
  legacy one.
- **No test infrastructure.**
- **Tutor session store relies on RLS alone** (see Security rule 3).
- **`student_profile` has no history and no age/consent state** — see
  `docs/ROADMAP.md` (Profile v2).
- `PROJECT.md.md` has a doubled extension and overlaps the docs set above.

## Working agreement

Challenge poor architectural decisions and propose better alternatives. Protect
long-term codebase quality even when it costs more up front. Never generate quick
fixes or knowingly create technical debt.
