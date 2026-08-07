# Engineering Metrics

Measured at the close of Sprint Beta. Every figure is reproducible from the
repository — commands are given so these can be re-run rather than trusted.

## Codebase

| Metric | Value |
|---|---|
| Lines in `src/` | 36,352 |
| Files in `src/` | 285 |
| Unreachable files | 20 (all retained deliberately — see [FUTURE_INTEGRATION.md](FUTURE_INTEGRATION.md)) |
| `any` occurrences | 2 |
| TypeScript | `strict: true` |
| Lint warnings | 0 |
| Largest file | `StudentLifeGuide.tsx` (1,818 lines, unreachable, backlogged) |

## API surface

| Metric | Sprint Beta start | End |
|---|---|---|
| Routes | 40 | 40 |
| On the shared pipeline | 1 | **36** (100% of eligible) |
| With schema validation | 1 | **30** |
| Rate limited | 1 | **36** |
| Paid AI routes rate limited | 1 / 10 | **10 / 10** |
| Duplicated inline auth blocks | 31 | **0** |
| Inlined Supabase clients | 4 | **0** |
| Distinct response shapes | 3 | **1** |
| Routes leaking internal errors | 9 | **0** |
| Enumerable `403` responses | 8 | **0** |

The 4 routes off the pipeline are `/api/debug/*` and `/api/test-groq`, which are
documented exceptions returning 403 in production.

## Database

| Metric | Value |
|---|---|
| Tables | 25 |
| Migrations | 19 |
| Tables with RLS enabled | 25 / 25 |
| Tables with owner-scoped policies | 22 (3 are shared reference data by design) |
| Service-role key usages | **0** |
| Indexes added in Sprint Beta | 3 |

## Testing

| Metric | Value |
|---|---|
| Passing tests | 64 |
| Gated RLS tests | 121 (activate on `TEST_SUPABASE_*`) |
| Test files | 6 |
| Covered | rate limiting, transcript windowing, task date maths, response envelope, prompt sanitisation |
| Not covered | components, E2E, RLS (written, not yet executed) |

## Bundle

| Route | First load JS |
|---|---|
| Shared baseline | 102 kB |
| `/papers` | 267 kB |
| `/workspace/[id]` | 259 kB |
| `/tasks` | 195 kB |
| `/dashboard` | 185 kB |

`next/dynamic` is used **0 times** — code splitting is Sprint Delta work.

## Sprint history

| Sprint | Commits | Outcome |
|---|---|---|
| Alpha | 5 | 20 files / 2,137 lines removed; unreachable code cut 42% |
| Beta | 17 | API pipeline, 5 defects fixed, RLS suite, product-limit config |

## Reproducing

```bash
# codebase
find src -name '*.ts' -o -name '*.tsx' | xargs wc -l | tail -1
grep -rnE ':\s*any\b|as any' src/ --include=*.ts --include=*.tsx | wc -l

# API surface
grep -rl createRoute src/app/api --include=route.ts | wc -l
grep -rl 'auth.getUser()' src/app/api --include=route.ts | wc -l
grep -rl RATE_LIMITS src/app/api --include=route.ts | wc -l

# database
grep -c 'enable row level security' supabase/migrations/*.sql
grep -rn 'SERVICE_ROLE' src/ | wc -l

# quality gates
npm run typecheck && npx next lint && npm test && npm run build
```
