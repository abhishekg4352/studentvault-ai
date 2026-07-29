# Architecture Decision Records

This folder contains the permanent record of architectural decisions for StudentVault AI.

## Index

- [ADR-0001](0001-use-react-context.md) — Use React Context for state management
- [ADR-0002](0002-chatcontainer-reuse.md) — AI Tutor reuses ChatContainer
- [ADR-0003](0003-supabase-storage.md) — Use Supabase Storage for uploads
- [ADR-0004](0004-tutor-sse.md) — AI Tutor uses dedicated SSE endpoint

## How to add a new ADR

1. Create `docs/adr/NNNN-short-title.md`
2. Use the template:
   ```md
   # ADR-NNNN: Title

   ## Status
   Proposed | Accepted | Deprecated | Superseded

   ## Context
   What is the issue?

   ## Decision
   What was chosen?

   ## Rationale
   Why this option over alternatives?

   ## Consequences
   What becomes easier? What becomes harder?
