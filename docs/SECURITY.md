# Security

## Model: RLS is the only authorization layer

Every database call is made with the **anon key** carrying the user's JWT. There is
no service-role key anywhere in `src/`, and none may be introduced without explicit
review — it bypasses RLS entirely and would silently void every policy in the
schema.

Consequences:

1. **A table without RLS is a public table.** Every migration that creates a table
   must enable RLS and define owner-scoped policies in the same file.
2. **A table with RLS but no policies is unreadable.** Both failure modes are bugs.
3. **Application code must still filter by owner.** RLS is the backstop, not the
   plan — defence in depth. Some helpers in `src/lib/tutor/session-store.ts`
   currently rely on RLS alone; that is tracked debt, not a pattern to copy.

### Permitted shared reads

`using (true)` is allowed only for deliberately shared, non-PII reference data:
`subject_catalog`, `dashboard_templates`, `subjects`, `topics`, `subtopics`,
`resource_tags`, and `previous_papers` (community hub).

Anything holding user PII must be owner-scoped.

## API authorization

Route handlers taking an `[id]` must assert ownership explicitly — authentication
alone is not authorization. Pattern and reference implementation in `API.md`.

Prefer **404 over 403** for resources the caller doesn't own so IDs can't be
enumerated.

## Storage

| Bucket | Rule |
|---|---|
| `vault` | Owner-scoped by folder prefix `{uid}/...` for read, write and delete |
| `papers` | Any authenticated user may read (community hub); write/delete owner only |

RLS does not cover object paths — never build a storage path from unvalidated
client input.

## Secrets

- `.env`, `.env*.local` and `_desktop-env-backup/` are gitignored. Verify with
  `git check-ignore -v <path>` before committing anything env-adjacent.
- Only `NEXT_PUBLIC_*` variables may reach the browser. Never prefix an API key.
- AI provider keys are read server-side inside `src/lib/ai/providers/` only.

## Diagnostic routes

Every debug/test route must be gated:

```ts
if (process.env.NODE_ENV === "production") {
  return NextResponse.json({ error: "Not allowed" }, { status: 403 });
}
```

and must never spend AI credits while unauthenticated.

## Minors, age and consent

The product deliberately serves users **under 13**. India's DPDP Act and COPPA
impose real obligations — verifiable parental consent, and restrictions on
behavioural tracking and targeted recommendations for children.

**Current gap:** nothing in the schema records date of birth or consent state, so
these rules cannot be enforced today. This blocks Analytics, Gamification,
Marketplace, and the Parent Portal.

Requirements for Profile v2:

- Date of birth and country stored in a dedicated, tightly-scoped table — not
  alongside general profile data.
- **Never store `is_minor` as a column.** Users age; derive it at query time from
  date of birth or you will ship a 13-year-old still flagged as 12.
- Separate consent flags for analytics, personalization, and marketing.
- Guardian relationship and consent status as first-class fields.
- Every personalization surface must degrade gracefully when consent is absent.

This is a legal domain — obtain qualified counsel. The engineering obligation is to
make the constraints *expressible* from day one.

## Review checklist

Before merging anything that touches data:

- [ ] New tables enable RLS **and** define policies
- [ ] No `using (true)` on user data
- [ ] Route handlers assert ownership, not just authentication
- [ ] No service-role key introduced
- [ ] No secret in a `NEXT_PUBLIC_*` variable
- [ ] Client input validated before reaching a query or storage path
- [ ] New diagnostic routes gated on `NODE_ENV`
- [ ] Errors don't leak internals to the client
- [ ] Consent respected for behavioural writes

## Resolved issues

**Profiles email exposure** — `profiles` (email, full name, institution, major) had
a `USING (true)` SELECT policy, letting any authenticated account read every user's
email. Fixed in `20260811_fix_profiles_email_exposure.sql` by scoping SELECT to the
owner. The application only ever read the caller's own profile, so the change was
behaviour-preserving.

**Unauthenticated AI endpoint** — `/api/test-groq` spent Groq credits on every
unauthenticated GET. Now gated on `NODE_ENV`.
