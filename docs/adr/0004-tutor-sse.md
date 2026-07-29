# ADR-0004: AI Tutor Uses Dedicated SSE Streaming Endpoint

## Status
Accepted

## Context
AI Tutor responses must stream token-by-token. Options:

1. Add SSE support to existing `/api/workspace/[id]` (JSON endpoint)
2. Create dedicated `/api/workspace/[id]/tutor` endpoint

## Decision
Create dedicated Tutor endpoint.

## Rationale
- Existing endpoint returns `JSON.stringify(...)` — incompatible with SSE
- SSE + JSON in same handler requires content-type branching (messy)
- Dedicated endpoint is cleaner, easier to test, easier to evolve

## Consequences
- One more endpoint to maintain
- Existing endpoint stays JSON-only (summary, notes, questions, flashcards)
- Future: AI Runner abstraction can unify them without breaking Tutor
