# Architecture

## Stack

- **Next.js 15** App Router · React 19 · **TypeScript strict**
- **Supabase** — Postgres, Auth, Storage
- **Tailwind CSS** · shadcn/ui (Radix primitives) · Framer Motion · Lucide
- State: **React Context** by default; Zustand only when genuinely necessary
  (see `docs/adr/0001-use-react-context.md`)

## Layering

Responsibilities never mix. Each layer may only depend on those below it.

```
  UI components        src/components/<module>/
        │
  Hooks               src/hooks/
        │
  Business logic      src/lib/<module>/
        │
  Data access         src/lib/<module>/  (server-only)
        │
  Supabase / AI       src/lib/supabase/ · src/lib/ai/
```

- Server-only modules declare `import "server-only"` at the top.
- Components never talk to Supabase directly — they call a lib function or a route.
- Types live in `src/types/` and `src/lib/supabase/types.ts` (generated).

## Directory map

| Path | Contains |
|---|---|
| `src/app/(app)/` | Authenticated pages (dashboard, vault, workspace, papers, tasks, profile, onboarding) |
| `src/app/api/` | Route handlers |
| `src/components/<module>/` | Module UI |
| `src/components/ui/` | shadcn primitives — the design system |
| `src/components/shared/` | Cross-module components |
| `src/lib/<module>/` | Business logic + data access |
| `src/lib/ai/` | Provider abstraction and prompts |
| `src/hooks/` | Reusable hooks |
| `src/types/` | Domain types |
| `supabase/migrations/` | Schema, RLS policies |
| `docs/adr/` | Architecture decision records |

## Modules

Authentication · Student Profile · Dashboard · Resource Vault · AI Workspace ·
AI Tutor · Planner · Analytics · Community · Marketplace · Placement Hub

Each module owns its UI, logic, types, and tables, and should be independently
removable. Cross-module access goes through the owning module's lib functions —
never by reaching into another module's tables directly.

## Request flow

**Server Component page** — the default. Page reads data via a server-only lib
function → renders. No client fetch, no loading state.

**Route handler** — for mutations, streaming, and client-initiated reads:

```
Route handler
  → authenticate (Supabase auth.getUser)
  → assert ownership of the [id] resource
  → call lib function
  → return JSON (or SSE)
```

Ownership assertion is mandatory and explicit — see `SECURITY.md`. The reference
implementation is `src/lib/vault/ownership.ts` used by
`src/app/api/documents/[id]/download/route.ts`.

**Server Actions** — used for form-driven mutations (profile, tasks).

## AI provider abstraction

`src/lib/ai/providers/` exposes a single `AIProvider` interface with a streaming
`chat()` method. `getProvider()` returns either one provider or a
`FallbackProvider` chain.

- Order: **Groq → Ollama → OpenAI → OmniRoute**, filtered to those configured.
- `AI_PROVIDER` forces one provider to the front.
- Fallback advances only if a provider fails **before** emitting any tokens; once
  output has streamed, the error propagates, because a partially sent stream cannot
  be restarted transparently.
- The init promise must never cache a rejection — a failed first init would
  otherwise be replayed to every later caller until restart.

Adding a provider: implement `AIProvider`, add it to `createProvider()` and
`configuredProviderNames()`. Nothing else should change.

## Streaming

The tutor streams over **SSE** rather than WebSockets
(`docs/adr/0004-tutor-sse.md`). Route handlers return a `ReadableStream` with
`Content-Type: text/event-stream` and `X-Accel-Buffering: no`.

## Caching and derived data

AI output is expensive and deterministic enough to cache. `workspace_outputs`
stores generated summaries/notes/questions/flashcards keyed by
`(document_id, user_id, action)`. Regeneration is explicit, never implicit.

## Known architectural debt

- **Duplicate workspace implementations.** `src/components/workspace/` (legacy) and
  `src/components/workspace-v2/` (current, wired into
  `src/app/(app)/workspace/[id]/page.tsx`). Do not extend the legacy one.
- **Single-owner authorization only.** No sharing, no roles, no multi-tenancy.
  Teacher/Parent portals will require a second authorization axis.
- **No test infrastructure** (`TESTING.md`).
