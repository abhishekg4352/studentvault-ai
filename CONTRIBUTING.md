# Contributing

## Setup

```bash
npm install
cp .env.example .env.local     # fill in Supabase + AI provider keys
npx supabase db push           # apply migrations
npm run dev
```

At least one AI provider must be configured: `GROQ_API_KEY`, `OLLAMA_HOST` /
`OLLAMA_BASE_URL`, `OPENAI_API_KEY`, or `OMNI_API_KEY`. `AI_PROVIDER` forces one to
the front of the fallback chain.

## Read first

| Doc | When |
|---|---|
| [CLAUDE.md](CLAUDE.md) | Always — the operating charter |
| [docs/PRODUCT_VISION.md](docs/PRODUCT_VISION.md) | Before proposing a feature |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Before adding a module |
| [docs/SECURITY.md](docs/SECURITY.md) | **Before touching data access — mandatory** |
| [docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md) | Before writing code |
| [docs/UI_GUIDELINES.md](docs/UI_GUIDELINES.md) · [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Before building UI |
| [docs/DATABASE.md](docs/DATABASE.md) · [docs/API.md](docs/API.md) | Before schema or route changes |
| [docs/TESTING.md](docs/TESTING.md) | Before claiming something works |

## Feature workflow

**Plan before code.** For anything beyond a trivial fix, write the plan and get
agreement first:

1. Feature overview
2. Architecture
3. Database changes
4. API design
5. Folder structure
6. Reusable components
7. Potential risks
8. Scalability considerations
9. Implementation plan

Then implement → review → optimise → document. Do not skip steps, and do not
generate quick fixes or knowingly create technical debt.

## Branches and commits

Branch off `main`. Conventional commits:

```
feat(vault): add resource bookmarking
fix(ai): stop caching a rejected provider init
chore: ignore local env backups
docs: document the RLS model
```

The body explains **why**, not what. Each commit should build on its own.

## Before opening a PR

```bash
npm run typecheck && npx next lint && npm test && npm run build
```

- Lint must be at **zero warnings**, not "only warnings".
- New API routes must use `createRoute` from `@/lib/api` — never hand-roll auth,
  validation, or error handling. See [docs/API.md](docs/API.md).
- Work through the manual checklist in [docs/TESTING.md](docs/TESTING.md). The
  suite covers pure logic only; there are no RLS, component, or E2E tests, so
  manual verification is still the main safety net for authorization.
- Verify migrations against a **fresh** database, not just your existing one.
- Update the docs your change affects, and add a `CHANGELOG.md` entry.
- Write an ADR in `docs/adr/` for any significant architectural decision.

## Database changes

Every migration that creates a table must, in the same file:

- `enable row level security`
- define owner-scoped policies
- add a trigger to maintain `updated_at`

`using (true)` is only for deliberately shared, non-PII reference data. Never
introduce a service-role key — it bypasses RLS entirely.

## Review checklist

- [ ] No `any`; strict types throughout
- [ ] No duplicated logic — extracted to a hook or lib function
- [ ] Nothing hardcoded that belongs in the database
- [ ] Layers respected: UI ↛ database
- [ ] RLS enabled with policies on new tables
- [ ] Routes assert ownership, not just authentication
- [ ] Loading, empty, and error states present
- [ ] Dark mode and mobile verified
- [ ] Accessible: keyboard, labels, contrast
- [ ] Docs and CHANGELOG updated
