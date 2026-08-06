# Product Limits

Every limit here is a **product decision**, not an engineering one.

They live in [`src/config/product-limits.ts`](../src/config/product-limits.ts)
and must never be hardcoded in a route, component, or library. Import them:

```ts
import { PRODUCT_LIMITS, getProductLimits } from "@/config/product-limits";
```

**Adding or changing a limit requires product approval.** Engineering may
identify a risk and recommend a value, but must not introduce one unilaterally
— see the working agreement in `CLAUDE.md`.

Mirroring a constraint that already exists in the database (e.g.
`tutor_sessions.title` is `CHECK (char_length between 1 and 200)`) is
*engineering*: it enforces an existing product decision earlier in the stack.
Inventing a new ceiling is *product*.

## Current limits

| Limit | Value | Enforced in |
|---|---|---|
| Workspace note | 100,000 chars | `/api/workspace/[id]/notes`, `…/[noteId]` |
| Comment | 5,000 chars | `/api/workspace/[id]/comments` |
| Annotation | 2,000 chars | `/api/workspace/[id]/annotations` |
| Chat message | 20,000 chars | shared `chatMessageSchema` |
| Chat context window | 50 messages | `prepareTranscript` (trims, never rejects) |
| Multi-document chat | 20 documents | `/api/workspace/multi-chat` + `MultiDocPicker` |

### Workspace note — 100,000 characters

Students should be able to store long lecture notes, AI-generated notes,
markdown documents, formulas and project documentation without friction.

**Trade-offs.** Roughly a 30-page document per note. Notes are fetched in bulk
by the list endpoint, so a user with many maximum-length notes produces a large
response. If that becomes a problem, paginate the list endpoint rather than
lowering the limit — the limit is the right size for the use case.

### Comment — 5,000 characters

Comments are discussions, not documents.

### Annotation — 2,000 characters

Annotations should stay contextual to the highlighted content.

### Chat message — 20,000 characters

A single message ceiling. Combined with the platform's request body limit, this
is what bounds payload size — the transcript itself is deliberately unbounded
(see below).

### Chat context window — 50 messages

**This limit trims; it never rejects.** Rejecting a tutoring session because it
grew long is a poor experience and punishes the most engaged users.

When history exceeds the window
([`prepareTranscript`](../src/lib/ai/prepare-transcript.ts)):

1. System messages are always preserved — they are instructions, not history,
   and do not consume the window.
2. The most recent 50 turns are kept; the final message is always kept, since
   it is the question being asked.
3. The dropped turns are **summarised into a compact memory block** by the
   model and prepended as a system message, preserving learning continuity.
4. If summarisation fails, the turns are dropped and the user is told.
5. Either way the client receives an SSE `notice` chunk and renders it.

**Context is never discarded silently.**

**Trade-offs.** Summarising costs one extra model call whenever a conversation
crosses the boundary, and it is lossy — nuance from early turns is compressed.
It is best-effort: a summariser failure never fails the user's actual question.

**Future scaling.** The window is a message count, which is a rough proxy for
tokens. A token-aware budget would use the context more efficiently, and is the
natural next step if long sessions become common.

### Multi-document chat — 20 documents

StudentVault is built for serious study: students routinely compare lecture
notes, lab manuals, previous papers, formula sheets, assignments and reference
books. 10 was unnecessarily restrictive; 40 would meaningfully increase prompt
cost.

**Enforced in two places by design.** The request schema rejects more than 20,
and `MultiDocPicker` disables selection at the limit. The picker loads up to 40
documents, so a server-only limit would turn a valid-looking selection into an
error. Both read the same constant.

**Trade-offs.** Every selected document is concatenated into one prompt, so this
directly bounds prompt size, cost and latency. 20 large documents is already a
very large prompt and may approach provider context limits.

**Future scaling.** Per-document truncation or retrieval (embedding the corpus
and selecting only relevant passages) would let this rise substantially without
a proportional cost increase.

## Subscription tiers

`src/config/product-limits.ts` resolves limits per tier:

```ts
getProductLimits("pro");
```

`TIER_OVERRIDES` is intentionally empty today — every tier receives the
baseline. The structure exists so introducing paid tiers is a change to that
map alone, with no edits anywhere in the application.

**When tiers ship:** schemas are module-level and cannot await a per-user
lookup, so they validate against `PRODUCT_LIMITS` (the permissive outer bound).
Per-request enforcement should call `getProductLimits(userTier)` inside the
handler, where the user is known.

## Not yet decided

Recorded so they are chosen deliberately rather than discovered in production:

- Maximum uploaded file size (currently bounded only by the Supabase bucket
  limits: 100 MB `vault`, 50 MB `papers`)
- Maximum documents per user
- Maximum planner tasks
- Maximum flashcards or quiz questions per document beyond
  `QUIZ_DEFAULTS.questionCountMax` (20)
- Daily AI usage quota per user — rate limits bound the *rate*, not the
  cumulative daily total
