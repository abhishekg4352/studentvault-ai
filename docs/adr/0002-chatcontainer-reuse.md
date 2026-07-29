# ADR-0002: AI Tutor Reuses ChatContainer

## Status
Accepted

## Context
The AI Tutor needs a chat-like UI with streaming, message history, and input. Options:

1. Build a parallel TutorChat component
2. Reuse existing ChatContainer with a mode flag
3. Extract a shared base component, both extend it

## Decision
Reuse existing ChatContainer with optional `tutorMode` prop.

## Rationale
- Avoids duplicate streaming, parsing, and message-list logic
- Tutor IS a specialized chat — same UX primitives (messages, input, scroll)
- Single point of bug fix for chat UX

## Consequences
- ChatContainer grows slightly (one extra prop)
- Tutor visual differentiation comes from wrapper components (Header, Welcome, FollowUpChips)
- Future: if Tutor diverges significantly, extract a `BaseChat` shared component
