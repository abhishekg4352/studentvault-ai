# API

Route handlers live in `src/app/api/`. Form-driven mutations use Server Actions
instead; server-rendered reads happen directly in Server Components.

## Conventions

- `export const runtime = "nodejs"` and `export const dynamic = "force-dynamic"`
  on handlers that touch auth or the database.
- Dynamic params are a **Promise** in Next.js 15: `{ params }: { params: Promise<{ id: string }> }`.
- JSON errors are `{ "error": "message" }` with a meaningful status.
- Validate request bodies before use; never trust client input.

### Mandatory auth + ownership shape

```ts
const auth = await authenticateVaultRequest();
if (!auth.ok) return jsonError(auth.error, auth.status);

const owned = await assertDocumentOwner(id, auth.userId);
if (!owned.ok) return jsonError(owned.error, owned.status);
```

Reference: `src/app/api/documents/[id]/download/route.ts`. RLS is the backstop,
not the plan — see `SECURITY.md`.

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

### Debug — dev only

`/api/debug/omni-ping` · `/api/debug/quiz-test` · `/api/debug/quiz/[id]` ·
`/api/test-groq`

All return **403** when `NODE_ENV === "production"`. Any new diagnostic route must
carry the same guard and must never spend AI credits while unauthenticated.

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
