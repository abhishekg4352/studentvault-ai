# Known Issues and Future Work

Honest inventory at release. Everything here is known, deliberate, and tracked —
nothing below is a surprise waiting to be discovered.

## Known issues

### Requiring a product decision

**Upload size inconsistency.** The application permits 200 MB
(`PRODUCT_LIMITS.upload.maxFileBytes`) but the `vault` storage bucket is capped
at 100 MB. An upload between the two passes validation and then fails at
storage with a confusing message. Resolution is a product decision — raise the
bucket limit, or lower the application limit. Not chosen unilaterally.

**Minor and consent state.** The product targets students from Class 6, meaning
users under 13, but nothing records date of birth or consent. India's DPDP Act
and COPPA impose real obligations, and this blocks Analytics, Gamification,
Marketplace and any Parent Portal. Age must be modelled before those ship, not
retrofitted afterwards.

### Engineering

| Issue | Severity | Note |
|---|---|---|
| **RLS suite never executed** | Medium | 121 tests written and gated; needs a test Supabase project. Authorization is verified by reasoning, not automation. |
| **Rate limiting is per-instance** | Medium | In-memory store means the effective ceiling is `limit × instances`. `RateLimitStore` is the seam; a Redis or Postgres implementation makes it a hard cap. |
| **`types.ts` is hand-maintained** | Medium | 1,255 lines that read as generated output. It has already drifted once, causing the `academic_tasks` production bug. Should be generated. |
| **No component or E2E tests** | Medium | Unit coverage only. |
| **Zero code splitting** | Medium | `next/dynamic` used 0 times; `/papers` ships 267 kB first-load. Students are on phones. |
| **`EmptyState` used once** | Low | Mandated everywhere by the UI guidelines, adopted in one place. |
| **7 icon buttons lack `aria-label`** | Low | Screen readers announce nothing for them. |
| **45 `select("*")` calls** | Low | Over-fetches, including large `jsonb` columns. |
| **Tutor mode in `/chat` is broken** | Low | `useChat` posts `{messages}` without `sessionId`, which the tutor endpoint rejects. Pre-existing; the workspace tutor is unaffected. |
| **Two workspace generations coexist** | Low | `workspace-v2` is a shell built on components from the legacy directory, so it is not a straightforward deletion. |
| **`features.ts` is a stub** | Low | Hardcoded flags with placeholder descriptions. Either make it real or remove it — a fake abstraction is worse than none. |
| **`PROJECT.md.md`** | Trivial | Doubled file extension. |

### Deliberately retained

20 unreachable files are kept on purpose — incomplete product features
(`StudentLifeGuide`, `PomodoroWidget`, `StudyStreaks`, `WeakTopicsCard`,
`TutorTab`), shared hooks, utilities and shared types. Unreachable is not the
same as dead. See [FUTURE_INTEGRATION.md](FUTURE_INTEGRATION.md).

## Future work

### Next — completes the platform

1. **Provision the RLS test project and run the suite.** Highest value
   available: the only access-control layer is automatically unverified.
2. **Shared rate-limit store** — converts a soft ceiling into a real one.
3. **Generate `types.ts`** with a drift check in CI.
4. **Component and E2E coverage** for the four UI states.

### Then — user-facing quality

5. Dynamic imports for heavy panels; adopt `EmptyState`; add `aria-label`s.
6. Add `toast` (the Radix dependency is already installed but no component
   exists) and choose a charting library — both block work already on the
   roadmap.
7. Decompose oversized modules (`dashboard/engine.ts` 778 lines,
   `OnboardingWizard.tsx` 768, `papers-hub.tsx` 757).

### Product-gated

8. **Student Profile v2** — education-stage timeline plus age and consent. The
   current profile is a mutable snapshot, so advancing Class 9 → 10 destroys the
   history the product's premise depends on.
9. Reconnect the Future Integration backlog during the Dashboard Epic.

### Deliberately not planned

Policy engine, RBAC, audit logs, background job queues, notification /
recommendation / search engines, admin module, marketplace. **No current
requirement pulls them.** The seams exist where they will be needed —
`resolveProductLimits` for policy, `RateLimitStore` for distributed limits — so
each is a contained change when a real requirement arrives.
