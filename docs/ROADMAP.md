# Roadmap

Status legend: **Shipped** · **Partial** — usable but incomplete · **Planned**

## Current state

| Module | Status | Notes |
|---|---|---|
| Authentication | Shipped | Supabase Auth, middleware-protected routes |
| Student Profile | Partial | Snapshot only — no history, no age/consent |
| Adaptive Dashboard | Partial | Widgets, focus items, weak topics, recommendations |
| Smart Resource Vault | Partial | Documents, taxonomy, bookmarks, progress |
| AI Workspace | Partial | v2 shell shipped; legacy implementation not yet removed |
| AI Tutor | Partial | 5 modes, SSE streaming, misconception tracking |
| Quiz Engine | Partial | Generation, difficulty planning, results |
| Flashcards | Partial | Generation and review |
| Mind Maps | Partial | Built from outline + learning hub cache |
| Study Planner | Partial | Tasks with due dates and recurrence |
| Performance Analytics | Planned | Weak topics exist; no longitudinal view |
| Gamification | Planned | |
| Community | Planned | Papers hub is the only shared surface today |
| Marketplace | Planned | |
| Teacher Portal | Planned | |
| Parent Portal | Planned | Depends on guardian/consent model |
| Placement Hub | Planned | |
| Career Guidance | Planned | |
| Working Professional | Planned | |

## Phasing

The full module list is **vision**, not backlog. Attempting it in order is how
education startups die — breadth before depth. Treat the roadmap in three horizons.

### Now — make the core trustworthy

Depth on what already exists, plus the foundations everything else needs.

1. ~~Fix the `academic_tasks` migration conflict~~ — done, see `DATABASE.md` →
   Resolved issues. **Verify migrations against a fresh database from now on**; this
   class of bug is invisible on an existing one.
2. **Student Profile v2** — stage timeline + age/consent. Every personalization
   feature depends on it, and retrofitting consent later is far more expensive.
3. **Consolidate the workspace** — remove the legacy implementation.
4. **Test infrastructure** — there is none today (see `TESTING.md`).
5. Finish the partials above to production quality against the checklist in
   `UI_GUIDELINES.md`.

### Next — the fundable product

Profile → Dashboard → Vault → Workspace → Tutor → Quiz → **Analytics**.

These seven modules are a complete, defensible product on their own. Performance
Analytics is the first genuinely new module worth building, because it is the
payoff for the continuity the profile timeline enables.

### Later — expansion

Gamification, Community, Teacher Portal, Parent Portal, Marketplace, Placement Hub,
Career Guidance, Working Professional.

Each of these multiplies surface area and compliance burden. None should start
before the Next horizon is genuinely production ready.

## Sequencing constraints

- **Parent Portal** requires the guardian/consent model from Profile v2.
- **Gamification / Marketplace / Analytics** touch minors' behavioural data — they
  require consent state to exist first.
- **Teacher Portal** introduces multi-tenancy and a second authorization axis; the
  current model is strictly single-owner (see `SECURITY.md`).

## Decision log

Significant architectural decisions belong in `docs/adr/`. Write an ADR before
starting any module in the Next or Later horizons.
