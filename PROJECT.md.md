# StudentVault AI — PROJECT.md

> Multi-tenant SaaS platform combining a secure document vault with an AI-powered study engine. Students upload notes/PDFs/recordings; the system ingests, embeds, and indexes them, then enables semantic search, auto-generated flashcards, exam practice, citation generation, and conversational Q&A grounded in the user's own materials.
>
> **Stack:** Next.js 14 (App Router) · TypeScript · Supabase · PostgreSQL · pgvector · OpenAI/Anthropic · Stripe · Vercel · Turborepo

---

## 1. Folder Structure

### Monorepo Layout (pnpm workspaces + Turborepo)

```
studentvault-ai/
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                          # Lint, type-check, test on PR
│   │   ├── deploy-web.yml                  # Vercel preview/prod deploy
│   │   ├── deploy-edge.yml                 # Supabase Edge Functions deploy
│   │   ├── db-migrate.yml                  # Run Supabase migrations
│   │   ├── security-scan.yml               # CodeQL + secret scan
│   │   └── release.yml                     # Semantic release + changelog
│   ├── CODEOWNERS
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── ISSUE_TEMPLATE/
│       ├── bug_report.md
│       └── feature_request.md
│
├── .vscode/
│   ├── settings.json
│   ├── extensions.json
│   └── launch.json
│
├── apps/
│   ├── web/                                # Main student-facing Next.js app
│   │   ├── app/
│   │   │   ├── (marketing)/                # Public routes, no auth
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx                # Landing
│   │   │   │   ├── pricing/page.tsx
│   │   │   │   ├── about/page.tsx
│   │   │   │   ├── blog/[slug]/page.tsx
│   │   │   │   └── careers/page.tsx
│   │   │   │
│   │   │   ├── (auth)/                     # Auth flow group
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── login/page.tsx
│   │   │   │   ├── signup/page.tsx
│   │   │   │   ├── forgot-password/page.tsx
│   │   │   │   ├── reset-password/page.tsx
│   │   │   │   ├── verify-email/page.tsx
│   │   │   │   ├── onboarding/page.tsx     # Multi-step
│   │   │   │   └── callback/route.ts       # OAuth callback
│   │   │   │
│   │   │   ├── (app)/                      # Authenticated app shell
│   │   │   │   ├── layout.tsx              # Sidebar + topbar
│   │   │   │   ├── dashboard/page.tsx
│   │   │   │   ├── vault/
│   │   │   │   │   ├── page.tsx            # Document list
│   │   │   │   │   ├── [id]/page.tsx       # Document detail
│   │   │   │   │   ├── upload/page.tsx
│   │   │   │   │   └── folders/[folderId]/page.tsx
│   │   │   │   ├── ai/
│   │   │   │   │   ├── page.tsx            # Chat hub
│   │   │   │   │   ├── chat/[conversationId]/page.tsx
│   │   │   │   │   ├── study/page.tsx      # AI study tools
│   │   │   │   │   └── exam/[examId]/page.tsx
│   │   │   │   ├── study/
│   │   │   │   │   ├── page.tsx            # Flashcards, sessions
│   │   │   │   │   ├── decks/page.tsx
│   │   │   │   │   ├── decks/[deckId]/page.tsx
│   │   │   │   │   └── sessions/[sessionId]/page.tsx
│   │   │   │   ├── tasks/page.tsx          # Tasks + calendar
│   │   │   │   ├── courses/page.tsx
│   │   │   │   ├── shared/page.tsx         # Items shared with me
│   │   │   │   ├── analytics/page.tsx
│   │   │   │   └── settings/
│   │   │   │       ├── page.tsx
│   │   │   │       ├── account/page.tsx
│   │   │   │       ├── billing/page.tsx
│   │   │   │       ├── ai/page.tsx
│   │   │   │       ├── notifications/page.tsx
│   │   │   │       ├── integrations/page.tsx
│   │   │   │       ├── security/page.tsx
│   │   │   │       └── team/page.tsx       # For org admins
│   │   │   │
│   │   │   ├── (share)/                    # Public share viewers
│   │   │   │   ├── share/[token]/page.tsx
│   │   │   │   └── embed/[token]/page.tsx
│   │   │   │
│   │   │   ├── api/
│   │   │   │   ├── trpc/[trpc]/route.ts    # tRPC handler
│   │   │   │   ├── rest/v1/                # OpenAPI public REST
│   │   │   │   │   ├── documents/route.ts
│   │   │   │   │   ├── documents/[id]/route.ts
│   │   │   │   │   ├── search/route.ts
│   │   │   │   │   ├── conversations/route.ts
│   │   │   │   │   └── webhooks/
│   │   │   │   │       ├── stripe/route.ts
│   │   │   │   │       ├── inngest/route.ts
│   │   │   │   │       └── clerk/route.ts
│   │   │   │   ├── upload/route.ts         # Direct Supabase upload URL
│   │   │   │   ├── download/[id]/route.ts
│   │   │   │   ├── og/route.ts             # OG image generation
│   │   │   │   └── health/route.ts
│   │   │   │
│   │   │   ├── layout.tsx                  # Root layout
│   │   │   ├── error.tsx
│   │   │   ├── not-found.tsx
│   │   │   ├── loading.tsx
│   │   │   ├── global-error.tsx
│   │   │   └── robots.ts
│   │   │
│   │   ├── components/
│   │   │   ├── ui/                         # Local shadcn primitives
│   │   │   ├── marketing/
│   │   │   ├── auth/
│   │   │   ├── dashboard/
│   │   │   ├── vault/
│   │   │   ├── ai/
│   │   │   ├── study/
│   │   │   ├── settings/
│   │   │   └── shared/
│   │   │
│   │   ├── lib/
│   │   │   ├── supabase/
│   │   │   │   ├── client.ts               # Browser client
│   │   │   │   ├── server.ts               # Server client (cookies)
│   │   │   │   ├── admin.ts                # Service role client
│   │   │   │   └── middleware.ts
│   │   │   ├── trpc/
│   │   │   │   ├── client.tsx
│   │   │   │   ├── server.ts
│   │   │   │   └── provider.tsx
│   │   │   ├── auth/
│   │   │   ├── analytics/
│   │   │   ├── monitoring/
│   │   │   ├── utils/
│   │   │   └── constants.ts
│   │   │
│   │   ├── hooks/
│   │   ├── stores/                         # Zustand stores
│   │   ├── styles/
│   │   │   ├── globals.css
│   │   │   └── themes/
│   │   ├── public/
│   │   │   ├── images/
│   │   │   ├── icons/
│   │   │   ├── fonts/
│   │   │   └── locales/{en,es,fr,de}.json
│   │   ├── content/                        # MDX content
│   │   ├── middleware.ts                   # Next.js middleware
│   │   ├── next.config.mjs
│   │   ├── tailwind.config.ts
│   │   ├── postcss.config.mjs
│   │   ├── components.json
│   │   ├── tsconfig.json
│   │   ├── package.json
│   │   └── .env.example
│   │
│   ├── admin/                              # Internal admin panel
│   │   ├── app/
│   │   │   ├── (auth)/login/page.tsx
│   │   │   ├── (panel)/
│   │   │   │   ├── layout.tsx
│   │   │   │   ├── page.tsx                # KPIs
│   │   │   │   ├── users/
│   │   │   │   ├── organizations/
│   │   │   │   ├── subscriptions/
│   │   │   │   ├── ai-usage/
│   │   │   │   ├── content-moderation/
│   │   │   │   ├── feature-flags/
│   │   │   │   ├── audit-logs/
│   │   │   │   ├── support-tickets/
│   │   │   │   └── system-health/
│   │   │   └── api/
│   │   ├── components/
│   │   ├── lib/
│   │   └── package.json
│   │
│   ├── mobile/                             # React Native (Expo)
│   │   ├── app/
│   │   ├── components/
│   │   ├── package.json
│   │   └── app.json
│   │
│   └── docs/                               # Documentation site (Fumadocs)
│       ├── app/
│       ├── content/docs/
│       └── package.json
│
├── packages/
│   ├── ui/                                 # Shared component library
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── button/
│   │   │   │   ├── card/
│   │   │   │   ├── dialog/
│   │   │   │   ├── form/
│   │   │   │   ├── data-table/
│   │   │   │   ├── chart/
│   │   │   │   ├── ai-chat/
│   │   │   │   ├── document-viewer/
│   │   │   │   ├── flashcard/
│   │   │   │   ├── upload-dropzone/
│   │   │   │   ├── rich-editor/
│   │   │   │   └── command-palette/
│   │   │   ├── hooks/
│   │   │   ├── lib/
│   │   │   ├── styles/
│   │   │   └── index.ts
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   ├── database/                           # Supabase schema + client
│   │   ├── supabase/
│   │   │   ├── config.toml
│   │   │   ├── migrations/                 # Versioned SQL migrations
│   │   │   │   ├── 20250101000000_init.sql
│   │   │   │   ├── 20250101000100_auth.sql
│   │   │   │   ├── 20250101000200_vault.sql
│   │   │   │   ├── 20250101000300_ai.sql
│   │   │   │   ├── 20250101000400_billing.sql
│   │   │   │   ├── 20250101000500_orgs.sql
│   │   │   │   ├── 20250101000600_rls.sql
│   │   │   │   ├── 20250101000700_vectors.sql
│   │   │   │   ├── 20250101000800_functions.sql
│   │   │   │   └── 20250101000900_seed.sql
│   │   │   ├── functions/                  # Edge Functions (Deno)
│   │   │   │   ├── process-document/
│   │   │   │   ├── generate-embeddings/
│   │   │   │   ├── ai-chat/
│   │   │   │   ├── generate-flashcards/
│   │   │   │   ├── generate-exam/
│   │   │   │   ├── transcribe-audio/
│   │   │   │   ├── citation-generator/
│   │   │   │   ├── stripe-webhook/
│   │   │   │   └── usage-meter/
│   │   │   ├── seed.sql
│   │   │   └── tests/
│   │   ├── src/
│   │   │   ├── types/
│   │   │   │   ├── database.ts             # Generated supabase types
│   │   │   │   └── domain.ts
│   │   │   ├── queries/                    # Typed query helpers
│   │   │   └── index.ts
│   │   ├── scripts/
│   │   │   ├── gen-types.sh
│   │   │   └── reset-db.sh
│   │   └── package.json
│   │
│   ├── ai/                                 # AI orchestration layer
│   │   ├── src/
│   │   │   ├── providers/
│   │   │   │   ├── openai.ts
│   │   │   │   ├── anthropic.ts
│   │   │   │   ├── google.ts
│   │   │   │   └── mistral.ts
│   │   │   ├── embeddings/
│   │   │   │   ├── chunker.ts              # Recursive + semantic chunking
│   │   │   │   ├── embedder.ts
│   │   │   │   └── retriever.ts            # Hybrid search
│   │   │   ├── prompts/
│   │   │   │   ├── chat.system.ts
│   │   │   │   ├── flashcards.system.ts
│   │   │   │   ├── exam.system.ts
│   │   │   │   ├── summary.system.ts
│   │   │   │   └── citation.system.ts
│   │   │   ├── pipelines/
│   │   │   │   ├── ingest.ts               # Doc → chunks → embed
│   │   │   │   ├── chat.ts                 # RAG pipeline
│   │   │   │   ├── flashcards.ts
│   │   │   │   ├── exam.ts
│   │   │   │   └── summary.ts
│   │   │   ├── safety/
│   │   │   │   ├── moderation.ts
│   │   │   │   ├── pii-redactor.ts
│   │   │   │   └── prompt-guard.ts
│   │   │   ├── evaluation/
│   │   │   │   ├── rag-eval.ts
│   │   │   │   └── golden-sets/
│   │   │   ├── cost.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── auth/                               # Auth utilities
│   │   ├── src/
│   │   │   ├── rbac.ts                     # Role definitions
│   │   │   ├── permissions.ts              # Permission matrix
│   │   │   ├── session.ts
│   │   │   ├── mfa.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── config/                             # Shared configs
│   │   ├── eslint-config/
│   │   ├── tsconfig/
│   │   ├── tailwind-config/
│   │   ├── postcss-config/
│   │   └── prettier-config/
│   │
│   ├── validators/                         # Zod schemas (shared)
│   │   ├── src/
│   │   │   ├── document.ts
│   │   │   ├── ai.ts
│   │   │   ├── billing.ts
│   │   │   ├── user.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── email/                              # Email templates (React Email)
│   │   ├── src/
│   │   │   ├── templates/
│   │   │   │   ├── welcome.tsx
│   │   │   │   ├── verify-email.tsx
│   │   │   │   ├── reset-password.tsx
│   │   │   │   ├── invoice.tsx
│   │   │   │   ├── quota-warning.tsx
│   │   │   │   └── shared-deck.tsx
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── analytics/                          # PostHog wrappers
│   ├── monitoring/                         # Sentry wrappers
│   ├── i18n/                               # Translation helpers
│   ├── sdk/                                # Public client SDK (npm)
│   │   ├── src/
│   │   │   ├── client.ts
│   │   │   ├── resources/
│   │   │   └── index.ts
│   │   └── package.json
│   └── feature-flags/
│       ├── src/
│       └── package.json
│
├── services/
│   ├── workers/                            # Background job workers (Node + Inngest)
│   │   ├── src/
│   │   │   ├── functions/
│   │   │   │   ├── document.ingest.ts
│   │   │   │   ├── embeddings.generate.ts
│   │   │   │   ├── flashcards.generate.ts
│   │   │   │   ├── exam.generate.ts
│   │   │   │   ├── audio.transcribe.ts
│   │   │   │   ├── citation.generate.ts
│   │   │   │   ├── usage.record.ts
│   │   │   │   ├── share.notify.ts
│   │   │   │   └── analytics.aggregate.ts
│   │   │   ├── inngest/
│   │   │   │   ├── client.ts
│   │   │   │   └── events.ts
│   │   │   └── index.ts
│   │   ├── Dockerfile
│   │   └── package.json
│   │
│   ├── realtime/                           # Supabase realtime + WS gateway
│   ├── search/                             # Optional: Meilisearch sidecar
│   └── crawler/                            # URL ingestion worker
│
├── infra/
│   ├── terraform/                          # IaC for Supabase project + DNS
│   ├── vercel/
│   │   ├── vercel.json
│   │   └── project.json
│   ├── supabase/
│   │   └── production.env
│   ├── github/
│   │   └── actions/
│   └── monitoring/
│       ├── grafana-dashboards/
│       └── alert-rules.yaml
│
├── scripts/
│   ├── setup.sh
│   ├── seed.ts
│   ├── smoke-test.ts
│   └── load-test.ts
│
├── .env.example
├── .nvmrc
├── .editorconfig
├── .gitignore
├── .prettierrc.json
├── .eslintrc.cjs
├── turbo.json
├── pnpm-workspace.yaml
├── package.json
├── README.md
├── ARCHITECTURE.md
├── CONTRIBUTING.md
├── SECURITY.md
├── LICENSE
└── CHANGELOG.md
```

### Naming & File Conventions

- **React components:** PascalCase files exporting PascalCase function (`VaultCard.tsx`).
- **Hooks:** `use*` prefix camelCase (`useDocument.ts`).
- **Server actions:** `actions.ts` colocated with route.
- **Types:** `*.types.ts`. Zod schemas: `*.schema.ts`.
- **Queries:** `*.queries.ts`. Mutations: `*.mutations.ts`.
- **Edge functions:** kebab-case folders, default export `handler(req)`.
- **Migrations:** `YYYYMMDDHHMMSS_name.sql`, monotonically increasing.

---

## 2. Database Schema

All tables live in the `public` schema unless prefixed `auth.` (Supabase managed). Extensions required: `pgcrypto`, `pgvector`, `pg_trgm`, `citext`, `uuid-ossp`, `pg_cron`, `pg_net`, `hypopg`.

### 2.1 Enumerated Types

| Enum | Values |
|---|---|
| `user_role` | `student`, `instructor`, `org_admin`, `super_admin` |
| `org_role` | `owner`, `admin`, `member`, `guest` |
| `plan_tier` | `free`, `student_pro`, `institution`, `enterprise` |
| `sub_status` | `trialing`, `active`, `past_due`, `canceled`, `incomplete`, `paused` |
| `doc_status` | `uploading`, `processing`, `ready`, `failed`, `archived` |
| `doc_type` | `pdf`, `docx`, `pptx`, `txt`, `md`, `image`, `audio`, `video`, `url`, `note` |
| `share_scope` | `private`, `link`, `org`, `public` |
| `share_role` | `viewer`, `commenter`, `editor` |
| `task_status` | `todo`, `in_progress`, `done`, `archived` |
| `task_priority` | `low`, `medium`, `high`, `urgent` |
| `exam_difficulty` | `easy`, `medium`, `hard`, `mixed` |
| `ai_job_status` | `queued`, `running`, `succeeded`, `failed`, `canceled` |
| `notif_type` | `share`, `comment`, `task`, `billing`, `system`, `ai` |
| `audit_action` | `create`, `read`, `update`, `delete`, `login`, `export`, `permission_change` |

### 2.2 Core Tables

#### `profiles` — extends `auth.users`
| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | `uuid` | PK, FK→`auth.users.id` ON DELETE CASCADE | Mirrors auth user |
| `email` | `citext` | NOT NULL, UNIQUE | Cached for fast lookups |
| `full_name` | `text` | | Display name |
| `avatar_url` | `text` | | CDN URL |
| `username` | `citext` | UNIQUE | Handle, nullable |
| `bio` | `text` | ≤500 chars | |
| `locale` | `text` | default `'en'` | BCP-47 |
| `timezone` | `text` | default `'UTC'` | IANA |
| `role` | `user_role` | default `'student'` | Global role |
| `onboarded_at` | `timestamptz` | | |
| `last_seen_at` | `timestamptz` | | |
| `metadata` | `jsonb` | default `'{}'::jsonb` | Flexible profile data |
| `created_at` | `timestamptz` | default `now()` | |
| `updated_at` | `timestamptz` | default `now()`, trigger-updated | |

Indexes: `idx_profiles_username`, `idx_profiles_email`, GIN on `metadata`.

#### `organizations` (Tenants)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `slug` | `text` UNIQUE NOT NULL | URL identifier |
| `name` | `text` NOT NULL | |
| `logo_url` | `text` | |
| `domain` | `text` | Verified custom domain |
| `plan_tier` | `plan_tier` default `'institution'` | |
| `settings` | `jsonb` | Branding, SSO config, retention |
| `sso_provider` | `text` | `saml`, `oidc`, null |
| `sso_config` | `jsonb` | Encrypted via pgcrypto |
| `seat_limit` | `int` | |
| `data_residency` | `text` | `us`, `eu`, `apac` |
| `is_active` | `bool` default true | |
| `created_at`/`updated_at` | `timestamptz` | |

#### `organization_members`
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `org_id` | `uuid` FK→`organizations.id` | |
| `user_id` | `uuid` FK→`profiles.id` | |
| `role` | `org_role` default `'member'` | |
| `invited_by` | `uuid` FK→`profiles.id` | |
| `joined_at` | `timestamptz` default `now()` | |
| UNIQUE | `(org_id, user_id)` | |

#### `plans` (catalog)
`id`, `code` (e.g. `student_pro_monthly`), `tier` (enum), `interval` (`'month'|'year'`), `price_cents`, `currency`, `stripe_price_id`, `features` (jsonb), `limits` (jsonb — `max_docs`, `max_ai_tokens_month`, `max_storage_mb`), `is_active`.

#### `subscriptions`
`id`, `user_id` (nullable for org subs), `org_id` (nullable), `plan_id` FK→`plans`, `stripe_sub_id` UNIQUE, `status` (`sub_status`), `current_period_start`, `current_period_end`, `cancel_at_period_end` bool, `canceled_at`, `trial_end`, `metadata` jsonb, timestamps. Indexes: `(user_id)`, `(org_id)`, `(status)`.

#### `entitlements` (materialized view/cache)
`user_id`, `org_id`, `tier`, `features` jsonb, `limits` jsonb, `period_start`, `period_end`. Refreshed via pg_cron + trigger on subscription changes. Used by RLS and quotas.

#### `folders`
`id` uuid PK, `user_id` FK→`profiles`, `org_id` FK→`organizations` (nullable), `parent_id` uuid self-FK (nullable for hierarchy), `name` text, `color` text, `icon` text, `position` int, `is_archived` bool default false, timestamps. Unique `(user_id, parent_id, name)`.

#### `documents` (the vault)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `owner_id` | `uuid` FK→`profiles.id` | |
| `org_id` | `uuid` FK→`organizations.id` nullable | NULL = personal |
| `folder_id` | `uuid` FK→`folders.id` nullable | |
| `title` | `text` NOT NULL | |
| `description` | `text` | |
| `type` | `doc_type` | |
| `status` | `doc_status` default `'uploading'` | |
| `source_url` | `text` | For `url` type |
| `storage_path` | `text` | Path in Supabase Storage |
| `mime_type` | `text` | |
| `size_bytes` | `bigint` | |
| `checksum` | `text` | SHA-256 |
| `page_count` | `int` | |
| `word_count` | `int` | |
| `language` | `text` default `'en'` | |
| `thumbnail_path` | `text` | |
| `extracted_text` | `text` | Cached full text |
| `metadata` | `jsonb` | EXIF, page tree, etc. |
| `ai_summary` | `text` | |
| `ai_topics` | `text[]` | |
| `processed_at` | `timestamptz` | |
| `last_opened_at` | `timestamptz` | |
| `is_starred` | `bool` default false | |
| `is_trashed` | `bool` default false | |
| `trashed_at` | `timestamptz` | |
| timestamps | | |

Indexes: `idx_documents_owner`, `idx_documents_org`, `idx_documents_status`, `idx_documents_type`, GIN trigram on `title`, GIN on `ai_topics`, partial index `WHERE is_trashed = false`.

#### `document_versions`
`id`, `document_id` FK, `version_number` int, `storage_path`, `size_bytes`, `checksum`, `change_note`, `created_by`, `created_at`. Unique `(document_id, version_number)`.

#### `document_chunks` (RAG corpus)
| Column | Type | Notes |
|---|---|---|
| `id` | `uuid` PK | |
| `document_id` | `uuid` FK CASCADE | |
| `org_id`/`user_id` | `uuid` | Denormalized for RLS speed |
| `chunk_index` | `int` | |
| `content` | `text` | |
| `tokens` | `int` | |
| `embedding` | `vector(1536)` | OpenAI text-embedding-3-small |
| `embedding_model` | `text` | |
| `metadata` | `jsonb` | page, section, headings |
| `created_at` | `timestamptz` | |

Indexes: HNSW `embedding vector_cosine_ops` with `m=16, ef_construction=64`; IVFFlat alternative. GIN trigram on `content`. Composite `(document_id, chunk_index)`.

#### `tags`
`id`, `owner_id`, `name` citext, `color`, UNIQUE `(owner_id, name)`.

#### `document_tags`
Junction: `document_id`, `tag_id`, PK composite.

#### `shares`
`id`, `resource_type` text (`'document'|'deck'|'exam'|'folder'`), `resource_id` uuid, `scope` `share_scope`, `token` text UNIQUE (for link shares), `password_hash` text nullable, `expires_at` timestamptz, `max_uses` int, `use_count` int default 0, `created_by`, timestamps.

#### `share_grants`
`id`, `share_id` FK, `grantee_type` text (`'user'|'org'|'email'`), `grantee_id` uuid nullable, `grantee_email` citext nullable, `role` `share_role`, `accepted_at` timestamptz, timestamps.

#### `flashcard_decks`
`id`, `owner_id`, `org_id` nullable, `title`, `description`, `subject`, `source_document_id` nullable, `is_ai_generated` bool, `share_id` nullable, `card_count_cache` int, `study_count_cache` int, timestamps.

#### `flashcards`
`id`, `deck_id` FK CASCADE, `position` int, `front` text, `back` text, `hint` text, `tags` text[], `difficulty` int 1–5, `media_url` text, timestamps.

#### `flashcard_reviews` (SRS data)
`id`, `flashcard_id` FK, `user_id` FK, `ease_factor` real, `interval_days` int, `repetitions` int, `due_at` timestamptz, `last_reviewed_at`, `last_quality` int (0–5 SM-2). Unique `(flashcard_id, user_id)`.

#### `study_sessions`
`id`, `user_id`, `deck_id` FK, `started_at`, `ended_at`, `cards_reviewed` int, `cards_correct` int, `duration_seconds` int, `mode` text (`'review'|'learn'|'cram'`).

#### `practice_exams`
`id`, `owner_id`, `org_id`, `title`, `subject`, `source_document_id`, `difficulty` `exam_difficulty`, `question_count`, `time_limit_minutes` int, `is_ai_generated` bool, `share_id`, timestamps.

#### `practice_questions`
`id`, `exam_id` FK, `position` int, `question_type` text (`'mcq'|'true_false'|'short_answer'|'essay'`), `prompt` text, `options` jsonb (for MCQ), `correct_answer` jsonb, `explanation` text, `points` int, `difficulty` int.

#### `exam_attempts`
`id`, `exam_id` FK, `user_id` FK, `started_at`, `submitted_at`, `score` numeric, `max_score` numeric, `answers` jsonb, `graded_at`, `graded_by` (user or `'ai'`).

#### `conversations`
`id`, `user_id`, `org_id`, `title`, `model` text, `system_prompt_id` uuid nullable, `pinned` bool, `archived` bool, `last_message_at`, `message_count_cache` int, timestamps.

#### `messages`
`id`, `conversation_id` FK CASCADE, `role` text (`'user'|'assistant'|'system'|'tool'`), `content` text, `tool_calls` jsonb, `tool_results` jsonb, `citations` jsonb (array of `{document_id, chunk_id, page, snippet, score}`), `model` text, `prompt_tokens` int, `completion_tokens` int, `latency_ms` int, `finish_reason` text, `created_at`. Index `(conversation_id, created_at)`.

#### `ai_jobs` (orchestration tracking)
`id`, `user_id`, `org_id`, `type` text (`'ingest'|'embed'|'flashcards'|'exam'|'summary'|'transcribe'|'citation'`), `resource_id` uuid, `status` `ai_job_status`, `progress` int 0–100, `payload` jsonb, `result` jsonb, `error` jsonb, `started_at`, `finished_at`, `attempts` int default 0, `max_attempts` int default 3.

#### `voice_notes`
`id`, `owner_id`, `document_id` nullable, `storage_path`, `duration_seconds` int, `transcription_id` uuid nullable, `language`, `created_at`.

#### `transcriptions`
`id`, `voice_note_id`, `text` text, `segments` jsonb (timestamped), `language`, `model` text, `tokens` int, `created_at`.

#### `tasks`
`id`, `user_id`, `org_id`, `course_id` nullable, `title`, `description`, `status` `task_status`, `priority` `task_priority`, `due_at` timestamptz, `remind_at`, `completed_at`, `linked_document_id`, `linked_deck_id`, `linked_exam_id`, `recurrence` jsonb (RRULE), `tags` text[], timestamps. Indexes `(user_id, status)`, `(user_id, due_at)`.

#### `courses`
`id`, `owner_id`, `org_id`, `name`, `code`, `term`, `color`, `instructor`, `syllabus_doc_id` nullable, timestamps.

#### `enrollments`
`id`, `course_id` FK, `user_id` FK, `role` text (`'student'|'ta'|'instructor'`), `enrolled_at`. UNIQUE `(course_id, user_id)`.

#### `notifications`
`id`, `user_id`, `type` `notif_type`, `title`, `body`, `data` jsonb, `read_at` timestamptz, `created_at`. Index `(user_id, read_at, created_at DESC)`.

#### `usage_events` (metering)
`id`, `user_id`, `org_id`, `metric` text (`'ai_tokens'|'ai_requests'|'storage_bytes'|'documents'|'embeddings'`), `quantity` numeric, `resource_id`, `metadata` jsonb, `occurred_at` timestamptz default `now()`. Partitioned monthly by `occurred_at`.

#### `usage_rollups` (materialized)
`user_id`, `org_id`, `metric`, `period_start`, `period_end`, `total` numeric, `limit` numeric. Refreshed hourly.

#### `audit_logs`
`id`, `actor_id`, `actor_ip` inet, `user_agent` text, `action` `audit_action`, `resource_type` text, `resource_id` uuid, `before` jsonb, `after` jsonb, `occurred_at` timestamptz default `now()`. Partitioned monthly. Index `(actor_id)`, `(resource_type, resource_id)`, `(occurred_at DESC)`.

#### `webhooks` (outgoing)
`id`, `owner_id`, `url`, `secret`, `events` text[], `is_active`, `created_at`. Plus `webhook_deliveries` for status.

#### `api_keys`
`id`, `owner_id`, `org_id` nullable, `name`, `prefix` text (display), `hash` text (sha256), `scopes` text[], `last_used_at`, `expires_at`, `revoked_at`, timestamps.

#### `feature_flags`
`id`, `key` text UNIQUE, `description`, `rules` jsonb (targeting), `is_enabled` bool, `updated_by`, `updated_at`.

#### `email_outbox`
`id`, `to_email`, `template`, `data` jsonb, `status`, `attempts`, `provider_message_id`, `scheduled_at`, `sent_at`.

### 2.3 Vector Schema (pgvector)

- `document_chunks.embedding` of dimension 1536 (configurable per model).
- HNSW index: `CREATE INDEX ON document_chunks USING hnsw (embedding vector_cosine_ops) WITH (m = 16, ef_construction = 64);`
- `ef_search` set per session: `SET hnsw.ef_search = 100;`
- Hybrid search: combine `1 - (embedding <=> $1)` with `ts_rank_cd(to_tsvector('english', content), plainto_tsquery('english', $2))`.

### 2.4 Functions & Stored Procedures

- `match_documents(query_embedding vector(1536), match_count int, filter jsonb)` — returns `(chunk_id, document_id, content, similarity, metadata)`.
- `hybrid_search(query_text text, query_embedding vector(1536), match_count int, filter jsonb)`.
- `get_user_entitlements(uid uuid)` — reads `entitlements` cache.
- `consume_quota(uid uuid, metric text, quantity numeric)` — atomic check-and-increment.
- `compute_study_streak(uid uuid)` — returns int.
- `soft_delete_document(doc_id uuid)`.
- `recompute_deck_counts(deck_id uuid)`.
- `purge_trashed_documents()` — pg_cron daily.
- `refresh_usage_rollups()` — pg_cron hourly.
- `rotate_api_key(key_id uuid)`.
- `handle_new_user()` — trigger inserts into `profiles` on `auth.users` insert.
- `set_updated_at()` — generic trigger function.
- `audit_trigger()` — generic row-change audit emitter.
- `record_ai_usage()` — called from Edge Functions via pg_net.

### 2.5 Row-Level Security (RLS)

RLS is **enabled on every tenant-data table**. Helper functions in `private` schema:

- `auth.uid()` — Supabase built-in.
- `auth.org_id()` — returns active org_id from JWT claim or session.
- `auth.user_role()` — returns `user_role`.
- `private.has_org_role(org uuid, roles org_role[])`.
- `private.is_member_of(org uuid)`.
- `private.has_entitlement(uid uuid, feature text)`.

Policy patterns:

**documents**
- `SELECT`: `owner_id = auth.uid() OR org_id = auth.org_id() AND private.is_member_of(org_id) OR EXISTS (SELECT 1 FROM share_grants sg JOIN shares s ON s.id=sg.share_id WHERE s.resource_id=documents.id AND sg.grantee_id=auth.uid() AND (s.expires_at IS NULL OR s.expires_at > now()))`.
- `INSERT`: `auth.uid() = owner_id AND private.has_entitlement(auth.uid(), 'create_documents')`.
- `UPDATE`: `owner_id = auth.uid() OR (org_id IS NOT NULL AND private.has_org_role(org_id, ARRAY['admin','owner']))`.
- `DELETE`: `owner_id = auth.uid() OR (org_id IS NOT NULL AND private.has_org_role(org_id, ARRAY['admin','owner']))`.

**document_chunks**
- Inherits permissions from `documents` via EXISTS subquery; also `org_id = auth.org_id() AND private.is_member_of(org_id)`.

**conversations / messages / flashcards / decks / exams / tasks / courses / notes / shares / notifications / usage_events** — analogous: owner OR org-member with appropriate role, plus share-grant checks.

**organizations** — `SELECT` if member; `UPDATE` only by `org_admin`/`owner`; `INSERT` only by `super_admin` (via service role).

**subscriptions / billing** — `SELECT` for self; modifications only via service role from Edge Functions responding to Stripe webhooks.

**audit_logs / usage_events** — `SELECT` denied to authenticated users; only service role.

**profiles** — `SELECT` public fields for any authenticated user; `UPDATE` for self only.

### 2.6 Realtime Channels

Supabase Realtime publications for: `messages`, `notifications`, `study_sessions`, `conversations` (presence). RLS applies to realtime subscriptions.

---

## 3. API Routes

### 3.1 API Surfaces

| Surface | Purpose | Auth | Transport |
|---|---|---|---|
| **tRPC** | Internal app-to-server, type-safe | Supabase session cookie | HTTP/2, RSC compatible |
| **Supabase Client** | Direct table access with RLS | User JWT | PostgREST + Realtime + Storage |
| **Edge Functions** | AI, webhooks, async jobs | Service role or signed | HTTPS, Deno runtime |
| **Public REST (OpenAPI 3.1)** | Third-party / SDK | API key (Bearer) | HTTPS, JSON |
| **Webhooks (incoming)** | Stripe, Inngest, OAuth | HMAC signature | HTTPS POST |
| **Webhooks (outgoing)** | Customer integrations | HMAC | HTTPS POST |
| **GraphQL (optional)** | Future | API key | HTTPS |

### 3.2 tRPC Routers (Primary Internal API)

Mounted at `/api/trpc/[trpc]`. Root router with sub-routers:

| Router | Procedures |
|---|---|
| `auth.*` | `me`, `updateProfile`, `deleteAccount`, `linkIdentity`, `unlinkIdentity`, `listSessions`, `revokeSession` |
| `documents.*` | `list(filters)`, `byId`, `create`, `update`, `trash`, `restore`, `permanentDelete`, `move`, `duplicate`, `star`, `getUploadUrl`, `confirmUpload`, `getDownloadUrl`, `versions.list`, `versions.restore`, `generateSummary`, `regenerateThumbnail` |
| `folders.*` | `list`, `tree`, `create`, `update`, `delete`, `move` |
| `tags.*` | `list`, `create`, `update`, `delete`, `attach`, `detach` |
| `search.*` | `semantic(q)`, `keyword(q)`, `hybrid(q)`, `suggest(q)` |
| `ai.chat.*` | `createConversation`, `sendMessage` (SSE stream), `listMessages`, `stop`, `regenerate` |
| `ai.study.*` | `generateFlashcards(documentId, opts)`, `generateExam(documentId, opts)`, `generateSummary(documentId)`, `generateCitation(sourceId)`, `transcribeUrl(url)` |
| `decks.*` | `list`, `byId`, `create`, `update`, `delete`, `addCard`, `updateCard`, `deleteCard`, `bulkImport`, `export` |
| `reviews.*` | `due(deckId)`, `submit(flashcardId, quality)`, `stats(deckId)` |
| `sessions.*` | `start`, `end`, `list`, `stats` |
| `exams.*` | `list`, `byId`, `create`, `update`, `delete`, `startAttempt`, `submitAttempt`, `grade` |
| `tasks.*` | `list(filters)`, `byId`, `create`, `update`, `delete`, `complete`, `snooze` |
| `courses.*` | `list`, `byId`, `create`, `update`, `delete`, `enroll`, `unenroll` |
| `notes.*` | `list`, `byId`, `create`, `update`, `delete` |
| `shares.*` | `create`, `update`, `revoke`, `listMine`, `listSharedWithMe`, `acceptInvite` |
| `notifications.*` | `list`, `unreadCount`, `markRead`, `markAllRead`, `subscribe` (push token) |
| `billing.*` | `getSubscription`, `getInvoices`, `createCheckoutSession`, `createPortalSession`, `getEntitlements`, `getUsage` |
| `orgs.*` | `my`, `byId`, `create`, `update`, `invite`, `removeMember`, `updateMemberRole`, `getMembers`, `getStats` |
| `webhooks.*` | `list`, `create`, `update`, `delete`, `test`, `getDeliveries` |
| `apiKeys.*` | `list`, `create`, `revoke` |
| `admin.*` | `users.list`, `users.updateRole`, `users.suspend`, `orgs.list`, `subs.list`, `usage.global`, `flags.list`, `flags.update`, `audit.search` (admin app only, gated by `super_admin`) |
| `health.*` | `ping`, `version` |

**Procedure types:** `query` (read), `mutation` (write), `subscription` (live updates). Middleware stack: `withLogger` → `withRateLimit` → `withAuth` → `withOrg` → `withEntitlements` → `withAudit` → `withErrorFormatting`.

### 3.3 Supabase Edge Functions (Deno)

| Function | Trigger | Purpose |
|---|---|---|
| `process-document` | HTTP from worker | Runs OCR/parsing pipeline (calls parser service), extracts text, returns chunks payload |
| `generate-embeddings` | HTTP from worker | Batches chunks, calls OpenAI embeddings, writes to `document_chunks` |
| `ai-chat` | HTTP from app (streaming) | Performs RAG retrieval, calls LLM, streams SSE back |
| `generate-flashcards` | HTTP from app | Retrieves chunks, prompts LLM, validates JSON, persists deck |
| `generate-exam` | HTTP from app | Same pattern for exams |
| `transcribe-audio` | HTTP from app | Calls Whisper API, writes `transcriptions` |
| `citation-generator` | HTTP from app | LLM-extracted citations in BibTeX/APA/MLA |
| `usage-meter` | Cron / event | Aggregates `usage_events` into `usage_rollups` |
| `stripe-webhook` | Stripe | Handles subscription lifecycle |
| `send-email` | DB trigger via pg_net | Sends templated email via Postmark/Resend |
| `share-notify` | DB trigger | Sends notifications on new share |
| `search-reindex` | Cron | Reconciles any drift in vectors |

All Edge Functions: CORS allowlist, JWT verification (except webhooks), structured logging to Sentry, idempotency keys, 10s timeout for synchronous; async via Inngest for longer jobs.

### 3.4 Public REST API (OpenAPI 3.1)

Versioned at `/api/rest/v1`. Resources: `documents`, `folders`, `decks`, `flashcards`, `exams`, `search`, `chat`. Authentication: `Authorization: Bearer sv_live_…` API key. Rate limit headers: `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`. Responses: RFC 7807 problem+json for errors. SDK: `@studentvault/sdk` (TypeScript) auto-generated from OpenAPI via `openapi-typescript` + `openapi-fetch`.

### 3.5 Next.js Route Handlers

```
/api/trpc/[trpc]                              # tRPC endpoint
/api/rest/v1/documents                        # GET list, POST create
/api/rest/v1/documents/[id]                   # GET, PATCH, DELETE
/api/rest/v1/documents/[id]/download          # GET signed URL
/api/rest/v1/search                           # GET hybrid search
/api/rest/v1/conversations                    # GET list, POST create
/api/rest/v1/conversations/[id]/messages      # POST send (SSE)
/api/rest/v1/decks                            # Flashcard decks
/api/rest/v1/exams                            # Practice exams
/api/upload                                   # POST → returns signed upload URL
/api/download/[id]                            # GET signed download URL
/api/og                                       # OG image generation
/api/health                                   # GET health check
/api/webhooks/stripe                          # Stripe webhook receiver
/api/webhooks/inngest                         # Inngest webhook receiver
/api/webhooks/clerk                           # Clerk webhook receiver
/callback                                     # OAuth callback
```

### 3.6 Inngest Event Catalog

| Event | Payload | Consumer Function |
|---|---|---|
| `document/uploaded` | `{documentId, storagePath, mimeType}` | `document.ingest` |
| `document/parsed` | `{documentId, chunks: [...]}` | `embeddings.generate` |
| `document/processed` | `{documentId}` | `analytics.aggregate`, `share.notify` (if shared) |
| `ai/flashcards.requested` | `{userId, documentId, opts}` | `flashcards.generate` |
| `ai/exam.requested` | `{userId, documentId, opts}` | `exam.generate` |
| `ai/transcribe.requested` | `{userId, voiceNoteId}` | `audio.transcribe` |
| `billing/subscription.changed` | `{userId, orgId, sub}` | `usage.record`, entitlement refresh |
| `usage/quota.exceeded` | `{userId, metric}` | `quota.notify` |
| `share/created` | `{shareId, resourceId}` | `share.notify` |

Inngest functions: idempotent, retried with exponential backoff (max 5), step functions for long pipelines, fan-out for parallel embedding.

### 3.7 Rate Limiting

- **Per-user:** 60 req/min default, 600 req/min on Pro.
- **Per-IP:** 100 req/min unauthenticated.
- **AI endpoints:** 5 concurrent streams/user, 1000 tokens/min default, 10000 on Pro.
- Implemented via Upstash Redis sliding window; quotas also enforced at DB layer via `consume_quota()`.

### 3.8 Error Model

```json
{
  "error": {
    "code": "QUOTA_EXCEEDED",
    "message": "AI token limit reached for current period",
    "details": { "limit": 50000, "used": 50000, "resetAt": "2025-02-01T00:00:00Z" },
    "requestId": "req_…"
  }
}
```

Codes follow `<DOMAIN>_<CONDITION>`: `AUTH_INVALID_CREDENTIALS`, `AUTH_EMAIL_UNVERIFIED`, `BILLING_QUOTA_EXCEEDED`, `DOC_NOT_FOUND`, `DOC_PROCESSING_FAILED`, `AI_MODEL_UNAVAILABLE`, `AI_CONTENT_BLOCKED`, `VALIDATION_FAILED`, `RATE_LIMITED`, `INTERNAL_ERROR`.

---

## 4. Features

### 4.1 Authentication & Account

- Email + password (Argon2id), magic links, OAuth (Google, Apple, Microsoft, GitHub), SAML/OIDC SSO, passkeys (WebAuthn), phone SMS OTP.
- TOTP MFA with 8 backup codes; required for org_admin and super_admin.
- Session management: max 10 concurrent, revocable from settings.
- Cross-tab sign-out via `BroadcastChannel`.
- Account deletion: 30-day soft delete then hard purge with `gdpr.purge_user(uid)`.
- Email change requires dual confirmation.
- Brute-force protection: 5 failed logins → 15 min lockout, exponential backoff.
- Audit logging for all auth events.

### 4.2 Document Vault

- **Upload:** drag-drop, TUS resumable for >50MB, multi-file, URL import (paste link → scrape), paste text as note.
- **Supported types:** PDF, DOCX, PPTX, TXT, MD, PNG/JPG/WebP, MP3/M4A/WAV, MP4.
- **Organization:** folders (nested hierarchy), tags, color, icon, position-based ordering, bulk move.
- **Viewing:** PDF.js viewer with thumbnails, page jump, zoom, highlights, text select. Image viewer. Audio waveform player. Video player.
- **Search:** hybrid (vector + keyword + trigram) with filters (type, tag, course, date, status), saved searches.
- **Versioning:** auto-versioned on replace, manual checkpoints, restore any version.
- **Star, trash, archive** with 30-day trash retention then auto-purge.
- **OCR** for scanned PDFs and images via Mistral OCR / Google Document AI.
- **Auto-tagging** via LLM topic extraction.
- **Auto-generated summary** on upload completion.
- **Full-text extraction** cached for fast keyword search.
- **Bulk operations:** move, tag, delete, export.

### 4.3 AI Study Engine

- **Semantic chat:** RAG over user's vault with streaming responses, inline citations (page, snippet, score), model selector (GPT-4o, Claude Sonnet, etc.), system prompt customization.
- **Context pinning:** attach specific docs/folders to a conversation.
- **Tools:** web search toggle, calculator, code interpreter (Pro+), image generation (Pro+).
- **Voice input:** Web Speech API + push-to-talk.
- **Auto-generated flashcards:** from document, with difficulty selector, card count, topic focus. SM-2 spaced repetition scheduling.
- **Manual flashcard editor:** rich text, hint, tags, media, image occlusion.
- **Study modes:** Review (SRS due cards), Learn (new cards), Cram (all cards).
- **Practice exams:** auto-generated (MCQ, T/F, short answer, essay) with difficulty and question count. Timer, autosave, AI grading for essays.
- **Citation generator:** BibTeX, APA, MLA, Chicago from any source in vault.
- **Summarization:** TL;DR, key points, outline, ELI5, study-guide formats.
- **Knowledge graph:** auto-extracted entity relationships across vault (beta).

### 4.4 Study Workflow

- **Study sessions** with full keyboard control (Space reveal, 1–4 rate, ←/→ navigate).
- **Streak tracking** with GitHub-style heatmap.
- **Mastery analytics:** retention curve, per-deck mastery, time spent, accuracy trends.
- **Spaced repetition** (SM-2 algorithm) with per-card scheduling.
- **Anki import/export** (`.apkg`).
- **CSV export** of decks, exam results, study stats.

### 4.5 Tasks & Calendar

- Tasks with priority, due date, recurrence (RRULE), reminders, course linking.
- Document/deck/exam linking from any task.
- Kanban + Calendar views. Drag-drop to reorder/reschedule.
- ICS export and iCal subscription URL.
- Push notifications (web push), email reminders.

### 4.6 Courses

- Course entities with name, code, term, color, instructor, syllabus doc.
- Enrollment: student / TA / instructor roles.
- Course-scoped document/deck/exam lists.
- Progress ring per course (% of materials reviewed, mastery).

### 4.7 Sharing & Collaboration

- **Share scopes:** private, link (token + optional password + expiry + max uses), org (member-visible), public.
- **Share roles:** viewer, commenter, editor.
- **Public share pages:** `/share/[token]` and `/embed/[token]`.
- **Notifications** on share grant and access.
- **Activity feed** for shared resources.
- **Comments** on shared docs (Pro+).

### 4.8 Organizations (Multi-tenancy)

- Workspace switching (personal ↔ org).
- Member management with invites by email.
- Org roles: owner, admin, member, guest.
- SSO config (SAML 2.0 / OIDC), custom domain, branding (logo, colors).
- Org-wide shared library of documents and decks.
- Seat-based billing with usage aggregation.
- Data residency (US/EU/APAC).
- Org audit log access for admins.

### 4.9 Billing & Plans

- **Tiers:** Free, Student Pro ($9.99/mo or $99/yr), Institution ($30/seat/mo), Enterprise (custom).
- **Limits per tier:** max docs, max AI tokens/month, max storage, max seats, retention period.
- Stripe checkout + customer portal.
- Trial periods (14 days Student Pro, 30 days Institution).
- Plan upgrades/downgrades with prorated billing.
- Usage meters in-app: AI tokens, storage, document count.
- Email alerts at 80%, 100% of quota.
- Invoice history, downloadable PDFs.
- Org-level vs user-level subscriptions.

### 4.10 Integrations

- **Google Drive:** import (OAuth, read-only).
- **Notion:** import pages as documents.
- **Canvas:** course roster sync.
- **OneDrive:** import (OAuth).
- **Zapier:** outgoing webhooks.
- **Public REST API + SDK** for custom integrations.

### 4.11 Notifications

- In-app bell with unread badge.
- Web push (VAPID).
- Email (transactional via Resend/Postmark).
- Per-type preferences (share, comment, task, billing, system, ai).
- Quiet hours.

### 4.12 Analytics & Insights

- Personal dashboard with study time, retention, mastery, streaks.
- Per-deck and per-course breakdowns.
- AI token consumption tracking.
- Knowledge map visualization (entity graph).
- Exportable reports (PDF/CSV).

### 4.13 Security Features

- Encrypted at rest (AES-256 via Supabase), TLS 1.3 in transit.
- Argon2id password hashing, 64MB cost.
- 2FA, passkeys, session management.
- IP + email throttling, lockout.
- API keys with scoped permissions and revocation.
- Audit log of security events.
- GDPR: data export, right to erasure.
- FERPA-aware handling for education data.

### 4.14 Admin Panel (Internal)

- User search, role management, suspension.
- Organization management.
- Subscription and billing overview.
- AI usage dashboards with cost breakdown.
- Feature flags CRUD with targeting rules.
- Audit log search.
- Support ticket triage.
- System health (DB, queue, AI providers).
- Content moderation queue for flagged shares.

---

## 5. User Flows

### 5.1 New User Signup → First Insight

1. **Landing page** (`/`) — hero, feature highlights, social proof, CTA "Get Started".
2. **Signup** (`/signup`) — email + password OR Google/Apple/Microsoft/GitHub button OR passkey.
3. **Email verification** gate (`/verify-email`) — magic link sent, page polls until confirmed.
4. **Onboarding wizard** (`/onboarding`, 4 steps):
   - **Step 1:** Profile — full name, avatar upload, username (optional), institution.
   - **Step 2:** Use case — student / instructor / study group; major/subject picker.
   - **Step 3:** First upload — drag-drop sample PDF or paste URL; system ingests in background.
   - **Step 4:** Tour — spotlight overlay on sidebar, dashboard, AI, vault.
5. **Dashboard** loads with greeting, empty state CTAs, "First document is processing..." toast.
6. Document finishes processing → push notification → user clicks → vault detail with AI summary.
7. **Activation prompt:** "Try asking AI about this document" → opens chat with suggested questions.

### 5.2 Daily Active Student

1. Open app → dashboard.
2. **Today panel** shows: 12 SRS cards due, 3 tasks due today, exam tomorrow.
3. Click "Start study" → review session runs, keyboard-controlled.
4. Marks cards Good/Easy/Hard → SM-2 schedules next reviews → streak increments.
5. Returns to dashboard → opens AI chat → asks "What are the key themes in my Biology notes from this week?"
6. AI streams answer with citations linking to source docs/pages.
7. Adds a follow-up voice message → transcribed → AI responds.
8. Marks a task complete → confetti animation.
9. Closes app; evening email digest sent summarizing progress.

### 5.3 Exam Prep Sprint

1. Student opens `/study/decks/[exam-prep-deck]`.
2. Sees 47 cards due → clicks "Start Cram".
3. Full-screen runner: card front → Space to flip → 1–4 to rate.
4. Finishes session → analytics page shows accuracy curve.
5. Generates practice exam from chapter PDF: `/ai/study` → "Generate exam" → picks difficulty "Hard", 20 questions → AI job queued.
6. Receives notification when ready → opens exam runner → timer starts → autosaves every answer.
7. Submits → AI grades short answers and essays within 30s → score displayed with per-question explanations.
8. Reviews weak topics → AI generates targeted flashcard deck.

### 5.4 Instructor Sharing with Class

1. Instructor uploads syllabus PDF → tags → creates folder "BIO 101".
2. Creates flashcard deck from chapter → publishes share link with expiry (end of semester).
3. Sends link via LMS announcement.
4. Students click link → `/share/[token]` → optional password → viewer opens deck.
5. Students can save a copy to their own vault (one-click fork).
6. Instructor sees analytics: how many students accessed, average scores (via shared exam).

### 5.5 Org Admin Onboarding Institution

1. Super_admin invites `admin@university.edu` as org_admin of "State University".
2. Org admin completes SSO setup (SAML metadata upload).
3. Custom domain verified (`vault.university.edu`).
4. Branding applied (logo, colors).
5. Admin uploads roster CSV → invites 5,000 students in bulk via email.
6. Students sign up via SSO → auto-added to org with `member` role.
7. Admin creates org-wide library of shared textbooks and resources.
8. Sets data residency to `us`, retention to "Until graduation + 1 year".
9. Monitors seat usage and AI consumption in admin dashboard.

### 5.6 Upgrade to Pro

1. Free user hits AI token quota → sees in-app upgrade modal with usage breakdown.
2. Clicks "Upgrade to Pro" → pricing page → "Get Pro" → Stripe Checkout.
3. Completes payment → Stripe webhook hits Edge Function → subscription updated → entitlements refreshed → user sees Pro badge in topbar.
4. Returns to chat → token limits lifted → AI features unlocked (larger context, citation styles, voice input).

### 5.7 Account Deletion (GDPR)

1. User goes to `/settings/security` → "Delete account" → confirmation dialog with consequences.
2. Confirms with password + email code → soft-delete triggered.
3. 30-day window: user can recover via email link.
4. After 30 days, `gdpr.purge_user(uid)` runs via cron: deletes all user-owned rows, deletes Storage objects, anonymizes audit logs (replace PII with `deleted_user_<hash>`), revokes all sessions and API keys.
5. Confirmation email sent; deletion certificate available for 7 days.

### 5.8 Document Upload → AI Ready

1. User drops 50-page lecture PDF onto vault.
2. TUS upload starts → progress bar → resumable on network drop.
3. On complete: row created with `status=uploading`, file moves to `vault/{user}/{doc}/`.
4. Worker picks up event `document/uploaded` → runs `process-document` (OCR if needed, extract text, generate thumbnails).
5. Chunker splits into 512-token chunks with 64 overlap, respects headings.
6. `generate-embeddings` batches chunks → OpenAI → writes `document_chunks` rows with `vector(1536)`.
7. `generateSummary` runs in parallel → writes `ai_summary` and `ai_topics`.
8. `document.processed` event fires → notification → user sees document badge turn green.
9. User opens document → AI summary at top, click-to-jump to source pages.

### 5.9 AI Chat with Citations

1. User types question in chat.
2. Edge Function `ai-chat` receives request → performs hybrid retrieval: embed query, find top-k chunks by vector cosine + keyword score, filter by user RLS.
3. Builds prompt with system instructions + retrieved context + conversation history.
4. Streams LLM response via SSE.
5. As tokens arrive, markdown renders progressively (Streamdown).
6. Citation chips inline `[1][2]` → hover shows snippet + page preview.
7. User clicks citation → viewer jumps to exact page in document.
8. User can rate response 👍/👎 → feedback stored for eval.
9. Token usage recorded to `usage_events` → quota decremented.

### 5.10 Org Admin Member Management

1. Org admin opens `/settings/team`.
2. Sees member list with roles, last active, storage used.
3. Clicks "Invite" → enters email + role → invite sent.
4. Invite email contains `/invite/[token]` link.
5. Recipient signs up or logs in → auto-added with role → notification fires.
6. Admin can change roles, remove members, transfer ownership.
7. All actions audit-logged and visible in org audit panel.

---

## 6. Supabase Architecture

### 6.1 Authentication

- **Provider:** Supabase Auth (manages sessions, JWTs, OAuth flows, password hashing with Argon2id, MFA TOTP, magic links).
- **Identity bridge:** Optional Clerk for SSO-heavy enterprise customers (synced to Supabase via Edge Function on user.created).
- **JWT design:**
  - Access token: 1 hour TTL, contains `sub`, `email`, `role`, `app_metadata.org_id`, `app_metadata.role`, `app_metadata.tier`.
  - Refresh token: rotating, 30-day TTL, HttpOnly Secure SameSite=Lax cookie (`sb-access-token`, `sb-refresh-token`).
- **Session continuity:** Next.js middleware calls `supabase.auth.getUser()` on every request.
- **Cross-tab:** `BroadcastChannel('auth')` for sign-out propagation.
- **MFA:** TOTP + WebAuthn passkeys; required for org_admin and super_admin.
- **RBAC:** Global roles (`student`, `instructor`, `org_admin`, `super_admin`); org roles (`owner`, `admin`, `member`, `guest`); resource roles (`viewer`, `commenter`, `editor`).

### 6.2 Postgres

- **Extensions enabled:** `vector`, `pg_cron`, `pg_net`, `pg_stat_statements`, `hypopg`, `pg_trgm`, `citext`, `pgcrypto`.
- **Connection pooling:** Supavisor transaction mode on `:6543` for serverless; session mode on `:5432` for workers.
- **Backups:** PITR (7 days) + daily logical to S3 (90 day retention).
- **Read replicas** for reporting.
- **Partitioning** for `usage_events` and `audit_logs` (monthly).
- **Materialized views** for `entitlements`, `usage_rollups`, refreshed hourly via pg_cron.
- **Triggers:** `handle_new_user` (auth.users → profiles), `set_updated_at`, `audit_trigger`, `record_ai_usage` (called via pg_net from Edge Functions).

### 6.3 Storage

| Bucket | Visibility | Purpose | Max Size | Allowed MIME |
|---|---|---|---|---|
| `vault` | private | Original document files | 100MB/file | pdf, docx, pptx, txt, md, png, jpg, webp, mp3, m4a, wav, mp4 |
| `thumbnails` | public | Document/page thumbnails | 5MB/file | png, webp, jpg |
| `previews` | public | First-page rendered PNGs | 5MB/file | png, webp |
| `avatars` | public | Profile pictures | 2MB/file | png, jpg, webp |
| `org-assets` | public | Org logos, banners | 5MB/file | png, jpg, svg, webp |
| `exports` | private | Generated exports (PDF, CSV, Anki) | 50MB/file | zip, pdf, csv, apkg |
| `temp` | private | TUS upload chunks, intermediate | 1GB/file | any |
| `public-share` | public-read | Files for public share links | 50MB/file | pdf, png, jpg, mp3, mp4 |
| `marketing` | public | Marketing site images | 10MB/file | png, jpg, webp, svg, avif |
| `invoices` | private | PDF invoices | 5MB/file | pdf |
| `backups` | private | Daily org backups (Enterprise) | 1GB/file | any |

#### Storage Path Conventions

```
vault/{user_id}/{document_id}/{version}/{filename}
thumbnails/{document_id}/page-{n}.webp
previews/{document_id}/page-{n}.webp
avatars/{user_id}/{hash}.webp
org-assets/{org_id}/logo-{hash}.webp
exports/{user_id}/{job_id}/{filename}
temp/{user_id}/{upload_id}/{chunk}-{n}
public-share/{share_id}/{filename}
marketing/{section}/{asset}.webp
invoices/{customer_id}/{year}/{invoice_id}.pdf
backups/{org_id}/{date}/snapshot.tar.zst
```

#### Storage RLS Policies

- `vault`: SELECT/INSERT/UPDATE/DELETE only for owner OR org member with `editor` role on resource.
- `thumbnails`, `previews`: SELECT public; write via service role only.
- `avatars`: SELECT public; INSERT/UPDATE for self only.
- `org-assets`: SELECT public; write for `org_admin`/`owner`.
- `exports`: SELECT for owner only; auto-delete after 7 days via cron.
- `temp`: SELECT/INSERT for owner; DELETE for owner or after 24h cron.
- `public-share`: SELECT public; write via service role.
- `invoices`: SELECT for owner or org owner/admin.
- `backups`: SELECT only for `org_owner`; write service role.

#### Upload Strategy

- **Resumable uploads:** TUS protocol via `tus-js-client` → `temp` bucket → on completion move to `vault/{user}/{doc}/{ver}/`.
- **Direct upload:** signed URL issued by tRPC `getUploadUrl` (5 min TTL, content-length constraints).
- **Multipart:** for files >50MB.
- **Validation:** MIME sniff (magic bytes), size, virus scan (ClamAV via worker).
- **Lifecycle:** on `confirmUpload`, document row created, worker processes, moves file, deletes `temp`.

#### Processing Pipeline

```
Upload → temp/ → Virus scan → Parse (PDF/DOCX/PPTX/image OCR) →
  Extract text → Generate page thumbnails + first-page preview →
  Chunk (recursive, 512 tokens, 64 overlap, respect headings) →
  Embed (batch 100, text-embedding-3-small) →
  Persist document_chunks → Update document.status='ready' →
  Generate AI summary (background) → Emit document/processed event
```

OCR provider: Mistral OCR or Google Document AI. Parser: `unpdf` for PDF, `mammoth` for DOCX, `jszip`+XML for PPTX, Tesseract.js fallback, Whisper for audio.

### 6.4 Realtime

- Publications for: `messages`, `notifications`, `study_sessions`, `conversations` (presence).
- RLS applies to realtime subscriptions.
- Used for: live chat message streaming, notification popover updates, study session syncing across devices, collaborative editing indicators.

### 6.5 Edge Functions (Deno Runtime)

| Function | Trigger | Purpose |
|---|---|---|
| `process-document` | HTTP from worker | OCR/parsing pipeline |
| `generate-embeddings` | HTTP from worker | Batch embed chunks |
| `ai-chat` | HTTP from app | RAG retrieval + LLM streaming |
| `generate-flashcards` | HTTP from app | LLM-driven deck creation |
| `generate-exam` | HTTP from app | LLM-driven exam creation |
| `transcribe-audio` | HTTP from app | Whisper transcription |
| `citation-generator` | HTTP from app | BibTeX/APA/MLA extraction |
| `usage-meter` | Cron / event | Aggregate usage_events |
| `stripe-webhook` | Stripe | Subscription lifecycle |
| `send-email` | DB trigger via pg_net | Transactional email |
| `share-notify` | DB trigger | New-share notifications |
| `search-reindex` | Cron | Reconcile vector drift |

All Edge Functions: CORS allowlist, JWT verification (except webhooks), structured logging to Sentry, idempotency keys, 10s timeout for synchronous; async via Inngest for longer jobs.

### 6.6 CDN & Transformation

- **CDN:** Supabase Storage backed by Cloudflare/Fastly.
- **Cache-Control:** `thumbnails` 30d immutable; `avatars` 7d; `public-share` 1h.
- **Image transforms:** `?width=400&quality=80&format=webp`.
- **Signed URLs:** default 1h TTL, max 7d.
- **Compression:** `Accept-Encoding: br, gzip`; HTTP/3.

### 6.7 Quotas & Lifecycle

- Storage quota per tier enforced at upload via `consume_quota('storage_bytes', size)`.
- `temp` bucket: 24h lifecycle → delete.
- `exports` bucket: 7d lifecycle → delete.
- Trashed documents: 30d soft, then hard delete via pg_cron.
- `pg_cron` jobs:
  - `*/15 * * * *` — purge expired `temp` files.
  - `0 3 * * *` — purge expired exports, refresh failed thumbnails.
  - `0 2 * * 0` — vacuum, reindex, refresh materialized views.

### 6.8 Disaster Recovery

- PITR enabled (7 days).
- Daily logical backups to S3 (encrypted, 90 day retention).
- Bucket versioning on `vault` and `org-assets`.
- Cross-region replication for Enterprise tier.
- RPO 5 min, RTO 1 hr (Pro); RPO 1 min, RTO 15 min (Enterprise with hot standby).

### 6.9 Local Development

- Supabase CLI for local stack: `supabase start` spins up Postgres + Auth + Storage + Realtime + Edge Functions in Docker.
- Branch-based development: `supabase branch create feat-x` → isolated DB for PR previews.
- Reset scripts: `supabase db reset`, `pnpm db:seed`.
- Type generation: `supabase gen types typescript --local > packages/database/src/types/database.ts`.

### 6.10 Security Posture

- Argon2id password hashing, 64MB cost.
- bcrypt for API key hashing.
- TLS 1.3 only, HSTS preload.
- CSP: `default-src 'self'; script-src 'self' 'nonce-…' https://js.stripe.com; frame-src https://js.stripe.com; connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.openai.com; img-src 'self' data: blob: https:;`
- Same-origin only cookies, CSRF via SameSite + double-submit.
- Brute-force: 5 failed → 15 min lockout, exponential.
- Audit: login, logout, password change, MFA change, role change, billing change, share creation, API key issuance.
- Secrets rotation: 90-day JWT secret, monthly API key for outbound integrations.
- No secrets in code, logs, or analytics; redacted by Sentry before_send.

---

*End of PROJECT.md*