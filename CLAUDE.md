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

## Project status — the foundation is frozen

Sprints Alpha and Beta are closed. **Platform engineering is frozen.** Only
these may modify the foundation:

- Critical bugs
- Security fixes
- Production deployment work
- Release blockers

Everything else builds *on top of* it. **Architecture changes now require
explicit approval** — propose, do not proceed.

The next phase is Product Development, which begins after deployment
verification is complete. Until the RLS suite has actually run, authorization is
STATICALLY VERIFIED, not VERIFIED (see Verification levels below).

## Commands

```bash
npm run dev            # next dev
npm run build          # next build
npm run typecheck      # tsc --noEmit
npm test               # vitest run
npm run test:watch     # vitest
npx next lint          # lint — must stay at zero warnings
npx supabase db push   # apply migrations in supabase/migrations/
```

Vitest covers pure logic only — there are no component, E2E, or **RLS policy**
tests yet. Since RLS is the sole authorization layer, never treat a green suite as
evidence that authorization works. See `docs/TESTING.md`.

## Verification levels

Every engineering statement belongs to exactly one of these. **Never present the
lower three as VERIFIED.**

| Level | Means |
|---|---|
| **VERIFIED** | Executed and observed. Runtime evidence exists. |
| **STATICALLY VERIFIED** | Confirmed by reading source, schema, or dependencies. Not executed. |
| **INFERRED** | A logical conclusion. Not directly observed. |
| **UNVERIFIED** | Cannot currently be tested — needs infrastructure, credentials, or a runtime. |

A clean typecheck, lint, test run or build is **VERIFIED** — those were executed.
Reading a policy and concluding it is correct is **STATICALLY VERIFIED**. A test
count the suite would produce if it ran is **INFERRED**. Anything needing a
database that does not exist yet is **UNVERIFIED**.

The distinction matters most exactly where it is most tempting to blur:
authorization in this project is enforced entirely by RLS, and until the RLS
suite has actually run, its correctness is STATICALLY VERIFIED — never VERIFIED.

State the level whenever a claim could reasonably be mistaken for something
stronger. Do not label the obvious ("VERIFIED: the file exists").

**Accuracy is more valuable than confidence.** Prefer "I don't know" over
"I think", and "UNVERIFIED" over "probably". Trust is earned by making
uncertainty visible, not by sounding certain. An overstated claim that later
proves wrong costs more than an honest gap ever does.

## Product decisions vs engineering decisions

**Never silently introduce a product constraint.** Maximum uploads, chat
documents, flashcards, quiz questions, workspace size, planner tasks, AI
context, resource size, daily usage — these are product decisions. Present the
problem, a recommendation, trade-offs, a suggested default and alternatives,
then wait for approval.

Refactoring, architecture, validation, ownership, caching, rate-limit
implementation, shared abstractions, logging, testing, security and performance
are engineering decisions and need no approval.

Mirroring a constraint that already exists in the database is engineering —
it enforces an existing product decision earlier in the stack. Inventing a new
ceiling is product.

All product limits live in `src/config/product-limits.ts` (tier-aware) and are
documented in `docs/PRODUCT_LIMITS.md`. Never hardcode one.

## Building API routes

Authenticated routes use `createRoute` from `@/lib/api`, which applies auth, rate
limiting, zod validation and error handling in one place so none can be forgotten
per-route. Handlers throw typed errors (`invalidInput`, `notFound`,
`upstreamFailure`); the wrapper converts them and logs anything unexpected as a
generic 500 so internals never reach the client.

Authentication is not authorization — a handler loading a resource by id must
still call `assertOwner` / `assertDocumentOwner`. Rate-limit anything that calls a
model with `RATE_LIMITS.ai`. See `docs/API.md`.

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

- **`academic_tasks` has two conflicting definitions** (`20250106000000` and
  `20260804_simple_tasks`). The simple-tasks shape is canonical; `20260812_reconcile_academic_tasks.sql`
  converges any database onto it. Do not reintroduce the legacy `type`/`priority`/
  `course` columns — they are retained as nullable only so no data is lost.
- **Duplicate workspace implementations.** `src/components/workspace/` (legacy, 9 of
  15 files have no external references) coexists with `src/components/workspace-v2/`
  (wired into `src/app/(app)/workspace/[id]/page.tsx`). Consolidate; don't extend the
  legacy one.
- **No RLS policy tests**, and no component or E2E tests. Authorization is
  entirely unverified by automation.
- **Most routes predate `createRoute`** — 31 of 40 still call `auth.getUser()`
  directly and only the AI paper route is rate limited. Migrate routes as you
  touch them; never add a new one the old way.
- **Two response shapes in circulation** — `@/lib/response` nests under `data`,
  `@/lib/vault/ownership` spreads. Prefer the former.
- **Rate limiting is per-instance** (in-memory). Needs a shared store for a hard
  ceiling in production — see `src/lib/api/rate-limit.ts`.
- **Tutor session store relies on RLS alone** (see Security rule 3).
- **`student_profile` has no history and no age/consent state** — see
  `docs/ROADMAP.md` (Profile v2).
- `PROJECT.md.md` has a doubled extension and overlaps the docs set above.

## Working agreement

Challenge poor architectural decisions and propose better alternatives. Protect
long-term codebase quality even when it costs more up front. Never generate quick
fixes or knowingly create technical debt.
