# Architecture Snapshot

State of the codebase at the close of Sprint Beta. A point-in-time record — for
the living rules see [ARCHITECTURE.md](ARCHITECTURE.md).

## At a glance

| | |
|---|---|
| Lines in `src/` | 36,352 |
| Files | 285 |
| API routes | 40 (36 on the shared pipeline, 4 documented exceptions) |
| Database tables | 25 across 19 migrations |
| React contexts | 3 (no global store) |
| Tests | 64 passing, 121 gated |
| `any` in `src/` | 2 |

## Request pipeline

Every authenticated request follows one path. There is no route-level bypass:
`createRoute` has no `auth: false` option, so a public route is one that visibly
does not use the wrapper.

```mermaid
flowchart TD
    R[Request] --> A[Authenticate<br/>supabase.auth.getUser]
    A -->|no session| E401[401]
    A --> RL[Rate limit<br/>per user + route]
    RL -->|exceeded| E429[429 + Retry-After]
    RL --> P[Validate params<br/>zod]
    P -->|invalid| E400[400]
    P --> B[Validate body<br/>zod]
    B -->|invalid| E400
    B --> L[Resolve product limits<br/>policy seam]
    L --> H[Handler]
    H --> O[Assert ownership<br/>domain service]
    O -->|not owned| E404[404]
    O --> S[Domain service<br/>business rules]
    S --> OK[jsonOk / SSE stream]
    H -.->|throws ApiError| ERR[Typed error]
    H -.->|throws anything else| LOG[Log + generic 500]
```

Ownership raises **404, never 403**, so resource ids cannot be enumerated.

## Layering

```mermaid
flowchart TD
    UI[UI components<br/>src/components] --> HK[Hooks<br/>src/hooks]
    UI --> RT[Route handlers<br/>src/app/api]
    HK --> RT
    RT --> API[API pipeline<br/>src/lib/api]
    API --> CFG[Product limits<br/>src/config]
    RT --> DS[Domain services<br/>src/lib/*]
    DS --> DB[Supabase client<br/>src/lib/supabase]
    DS --> AI[AI providers<br/>src/lib/ai]
    DB --> PG[(Postgres + RLS)]
    AI --> EXT[Groq / Ollama / OpenAI / OmniRoute]
```

Dependencies only point downward. `src/lib/api` is infrastructure and imports no
domain module — which is why `assertOwnedDocument` lives in
`src/lib/workspace/` rather than in the API layer.

## Folder structure

```
src/
├── app/
│   ├── (app)/          authenticated pages — dashboard, vault, workspace,
│   │                   papers, tasks, profile, onboarding, tools
│   ├── (auth)/         login, signup, forgot-password
│   ├── (marketing)/    public landing
│   ├── auth/           Supabase auth callback
│   └── api/            40 route handlers
├── components/
│   ├── ui/             shadcn primitives — the design system
│   ├── shared/         cross-module components
│   └── <module>/       app, chat, dashboard, learning, library, onboarding,
│                       papers, tasks, tools, tutor, vault, workspace,
│                       workspace-v2
├── config/
│   └── product-limits.ts   product limits + policy-engine seam
├── hooks/              reusable hooks
├── lib/
│   ├── api/            createRoute, ownership, errors, rate limiting, schemas
│   ├── ai/             providers, prompts, transcript windowing
│   ├── supabase/       server/browser clients, generated types
│   └── <module>/       dashboard, learning, library, papers, pdf, profile,
│                       quiz, tasks, tutor, vault, workspace, workspace-v2
├── test/
│   └── rls/            gated cross-user isolation suite
└── types/              domain types
supabase/migrations/    19 migrations, schema + RLS
docs/                   architecture, database, API, security, limits, ADRs
```

## Dependency graph

```mermaid
flowchart LR
    subgraph Runtime
        NEXT[next 15<br/>React 19]
        SB[@supabase/supabase-js<br/>@supabase/ssr]
        ZOD[zod]
        OAI[openai SDK]
        PDF[pdf-parse]
    end
    subgraph UI
        TW[tailwindcss]
        RADIX[@radix-ui/*]
        FM[framer-motion]
        LU[lucide-react]
        CVA[class-variance-authority]
    end
    subgraph Dev
        TS[typescript strict]
        ES[eslint]
        VI[vitest]
    end

    APP[StudentVault AI] --> NEXT
    APP --> SB
    APP --> ZOD
    APP --> UI
    NEXT --> OAI
    NEXT --> PDF
    APP -.test.-> VI
    APP -.build.-> TS
    APP -.lint.-> ES
```

**Runtime dependencies: 20.** No state-management library, no data-fetching
library, no UI kit beyond Radix primitives, no charting library yet. The
`openai` SDK serves every OpenAI-compatible provider including Groq and
OmniRoute.

## AI provider chain

```mermaid
flowchart LR
    G[getProvider] --> C{configured?}
    C -->|one| S[Single provider]
    C -->|several| F[FallbackProvider]
    F --> GQ[Groq] -->|fails pre-stream| OL[Ollama]
    OL -->|fails pre-stream| OA[OpenAI]
    OA -->|fails pre-stream| OM[OmniRoute]
```

Fallback advances **only** if a provider fails before emitting tokens; once
output has streamed the error propagates, because a partially sent stream cannot
be restarted transparently. A failed init is never cached.

## Deliberate architectural choices

| Choice | Reason |
|---|---|
| RLS as the only authorization layer | No service-role key exists, so policies cannot be bypassed by application code |
| React Context, no Zustand | 3 contexts, all memoized; nothing needs cross-tree shared state |
| Server Components by default | `"use client"` pushed to leaves |
| `jsonb` for AI output, not normalised tables | Output shape varies per action and is read whole |
| `uuid[]` for session documents | Small, per-user, always read whole |
| Product limits behind a resolver | Policy engine plugs in without touching call sites |
| Domain services own business rules | Same rules apply to REST, server actions and future jobs |
