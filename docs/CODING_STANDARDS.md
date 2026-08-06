# Coding Standards

## TypeScript

`strict: true`. **`any` is banned** — the codebase currently has 2 occurrences in
all of `src/`; keep it that way.

- `unknown` + narrowing for genuinely unknown input (parsed JSON, caught errors).
- `interface` for object shapes; `type` for unions, intersections, and utilities.
- Prefer union literals over enums: `type Level = "school" | "college"`.
- Derive database types from `src/lib/supabase/types.ts` rather than redeclaring.
- Never use non-null `!` to silence the compiler; narrow properly. The exception is
  known-present env vars at module boundaries.
- Type function returns explicitly at module boundaries.

```ts
// wrong
const body = await req.json() as any;

// right
const raw: unknown = await req.json();
const body = (raw ?? {}) as Record<string, unknown>;
if (typeof body.content !== "string" || !body.content.trim()) {
  return jsonError("content must be a non-empty string", 400);
}
```

## Naming

| Kind | Convention | Example |
|---|---|---|
| Components | PascalCase | `WeakTopicsCard.tsx` |
| Hooks | camelCase, `use` prefix | `useVaultRowActions.ts` |
| Lib modules | kebab or camel | `session-store.ts` |
| Types | PascalCase | `TutorSession` |
| Constants | SCREAMING_SNAKE | `MAX_MESSAGE_CONTENT` |
| DB columns | snake_case | `education_level` |

Map snake_case rows to camelCase domain objects at the data-access boundary (see
`mapRowToSession`), so snake_case never leaks into components.

## Structure

- One component per file; co-locate its sub-components only if private to it.
- Business logic belongs in `src/lib/<module>/`, never in a component.
- Shared logic lives in a hook or lib function — **never duplicate**.
- Nothing hardcoded that belongs in the database.
- Server-only modules start with `import "server-only"`.
- Import with the `@/` alias, not deep relative paths.

## Server vs client

Server Components are the default. Add `"use client"` only for interactivity, and
push it as far down the tree as possible — a leaf, not a page.

Secrets, `process.env` (non-`NEXT_PUBLIC_`), and database calls are server-only.

## Errors

- Catch narrowly; never swallow silently. An empty `catch {}` needs a comment
  explaining why.
- Log the real error server-side; return a safe message to the client.
- Never leak internals, stack traces, or provider errors to the browser.
- Async work that can fail in a route must return a meaningful status (`API.md`).

## React

- Rules of Hooks, always. Do not suppress `react-hooks/exhaustive-deps` — fix the
  dependency. If a value is genuinely stable, prove it with `useCallback`/`useMemo`.
- Keys are stable ids, never array indices.
- Clean up timers, listeners, and subscriptions in the effect's return.
- Derive state during render instead of syncing it in an effect.

## Comments

Explain **why**, not what. Document non-obvious constraints — an ordering
requirement, a protocol quirk, a security reason. Delete commented-out code; git
remembers.

## Git

- Conventional commits: `feat(module): …`, `fix(module): …`, `chore: …`,
  `docs: …`. Body explains *why*.
- Each commit should build on its own.
- Branch off `main`; never commit 100 files at once again.

## Before every commit

```bash
npx tsc --noEmit && npx next lint && npm run build
```

Lint must be at **zero warnings** — not "only warnings". Warnings accumulate into
noise that hides real defects, and unused variables are frequently a symptom of a
real bug (a computed value that never reached its destination).
