# API

Route handlers live in `src/app/api/`. Form-driven mutations use Server Actions
instead; server-rendered reads happen directly in Server Components.

## Build routes with `createRoute`

`src/lib/api/` is the API foundation. Authenticated routes should be built with
`createRoute`, which applies authentication, rate limiting, input validation and
error handling in one place so none of them can be forgotten per-route.

```ts
import { z } from "zod";
import { createRoute, RATE_LIMITS, assertDocumentOwner } from "@/lib/api";

export const POST = createRoute({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({ content: z.string().trim().min(1).max(4000) }),
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ supabase, userId, body, params }) => {
    const doc = await assertDocumentOwner(supabase, params.id, userId);
    // ...
  },
});
```

- **Every wrapped route authenticates** — there is no `auth: false` option, so a
  route cannot silently ship unauthenticated. Genuinely public routes simply
  don't use the wrapper, which makes them obvious in review.
- **Authentication is not authorization.** A handler that loads a resource by id
  must still call `assertOwner` / `assertDocumentOwner`. RLS is the backstop, not
  the plan — see `SECURITY.md`.
- Handlers signal failure by **throwing** a typed error (`invalidInput`,
  `notFound`, `upstreamFailure`, …). The wrapper converts it to the standard
  shape; anything unexpected is logged and returned as a generic 500 so
  internals never reach the client.
- Rate limiting defaults to `RATE_LIMITS.standard`. Pass `RATE_LIMITS.ai` on
  anything that calls a model, `RATE_LIMITS.upload` for file intake, or `null` to
  opt out deliberately.

### Response shape

```
{ "ok": true,  "data": ... }
{ "ok": false, "error": "message" }
```

Helpers live in `src/lib/response.ts`. Note that
`src/lib/vault/ownership.ts` still exports an older `jsonOk` that spreads its
argument (`{ok: true, ...data}`) rather than nesting it under `data` — routes
using it have not been migrated yet. Prefer `@/lib/response`.

### Other conventions

- `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"`
  on handlers that touch auth or the database.
- Dynamic params are a **Promise** in Next.js 15; `createRoute` awaits and
  validates them for you.

### Status codes

| Code | Meaning |
|---|---|
| 400 | Missing/invalid input |
| 401 | Not authenticated |
| 403 | Authenticated but not permitted (includes prod-gated debug routes) |
| 404 | Not found, or not owned by the caller |
| 502 | Upstream (storage or AI provider) failure |

Prefer **404 over 403** for resources the caller doesn't own, so IDs aren't
enumerable.

## Routes

### Chat & AI

| Route | Method | Purpose |
|---|---|---|
| `/api/chat` | POST | General chat (streaming) |
| `/api/chat/provider` | GET | Active provider label |
| `/api/summarize` | POST | Summarize text |
| `/api/upload` | POST | Upload + extract document text |

### Documents

| Route | Method | Purpose |
|---|---|---|
| `/api/documents/[id]` | GET, DELETE | Fetch / remove a document |
| `/api/documents/[id]/download` | GET | Stream file (ownership asserted) |
| `/api/documents/[id]/star` | POST | Toggle starred |

### Vault

| Route | Method | Purpose |
|---|---|---|
| `/api/vault/documents` | GET | List documents |
| `/api/vault/links` | GET | Linked resources |
| `/api/vault/resources/[id]` | GET | Resource detail |
| `/api/vault/resources/[id]/analyze` | POST | AI analysis |
| `/api/vault/resources/[id]/bookmark` | POST | Toggle bookmark |
| `/api/vault/resources/[id]/progress` | POST | Update progress |
| `/api/vault/resources/[id]/view` | POST | Record a view |

### Workspace

| Route | Method | Purpose |
|---|---|---|
| `/api/workspace/[id]` | GET | Workspace document |
| `/api/workspace/[id]/chat` | POST | Document chat (SSE) |
| `/api/workspace/[id]/notes` · `/notes/[noteId]` | CRUD | Notes |
| `/api/workspace/[id]/comments` · `/comments/[commentId]` | CRUD | Comments |
| `/api/workspace/[id]/annotations` · `/annotations/[annotationId]` | CRUD | Annotations |
| `/api/workspace/[id]/outline` | GET | Document outline |
| `/api/workspace/[id]/mindmap` | GET | Mind map |
| `/api/workspace/[id]/progress` | GET, POST | Progress |
| `/api/workspace/sessions` · `/sessions/[sessionId]` | CRUD | Multi-doc sessions |
| `/api/workspace/multi-chat` | POST | Chat across documents |

### Tutor

| Route | Method | Purpose |
|---|---|---|
| `/api/workspace/[id]/tutor` | GET, POST | List / create sessions |
| `/api/workspace/[id]/tutor/[sessionId]` | GET, PATCH, DELETE | Session detail |
| `/api/workspace/[id]/tutor/[sessionId]/chat` | POST | Streamed reply (SSE) |

### Quiz & Learning

| Route | Method | Purpose |
|---|---|---|
| `/api/quiz/[id]` | GET, POST | Generate / fetch quiz |
| `/api/quiz/[id]/results` | GET, POST | Results |
| `/api/learning/[id]` | GET | Learning hub content |

### Papers, Profile

| Route | Method | Purpose |
|---|---|---|
| `/api/papers/generate` | POST | Generate a practice paper |
| `/api/roles/info` | GET | Role/education-level metadata |

### Debug — the only routes exempt from `createRoute`

`/api/debug/omni-ping` · `/api/debug/quiz-test` · `/api/debug/quiz/[id]` ·
`/api/test-groq`

**These four are deliberate, documented exceptions.** `createRoute` always
authenticates, and these are diagnostics that must be callable without a
session while debugging locally. Wrapping them would defeat their purpose.

The exemption is safe only because each returns **403 when
`NODE_ENV === "production"`**, so none is reachable in a deployed environment.

Any new diagnostic route must carry the same guard and must never spend AI
credits while unauthenticated. **Every other authenticated route uses
`createRoute` — 36 of 40.**

## Streaming (SSE)

Tutor and chat endpoints return a `ReadableStream`:

```
Content-Type:      text/event-stream; charset=utf-8
Cache-Control:     no-cache, no-transform
Connection:        keep-alive
X-Accel-Buffering: no
```

`X-Accel-Buffering: no` is required or proxies will buffer the whole response and
defeat streaming. Errors after the first token cannot be converted into a status
code — surface them in-stream.
