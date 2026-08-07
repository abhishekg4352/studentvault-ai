# Entity Relationship Diagram

25 tables across 19 migrations. Every table has RLS enabled; see
[SECURITY.md](SECURITY.md) for the policy model and
[DATABASE.md](DATABASE.md) for column-level detail.

`auth.users` is Supabase-managed. `profiles` extends it 1:1 via a trigger, and
most tables reference one or the other — the three original tables use
`owner_id → profiles`, everything since uses `user_id`.

## Identity and profile

```mermaid
erDiagram
    auth_users ||--|| profiles : "extends (trigger)"
    profiles ||--o| student_profile : "has"
    profiles ||--o| dashboard_settings : "has"
    profiles ||--o{ user_subjects : "studies"
    subject_catalog ||--o{ user_subjects : "provisions"

    profiles {
        uuid id PK
        text email
        text full_name
        text institution
        text major
    }
    student_profile {
        uuid user_id FK
        text education_level
        text class
        text board
        text stream
        text degree
        text competitive_exam
        bool onboarding_completed
    }
```

## Documents and Smart Vault

```mermaid
erDiagram
    profiles ||--o{ documents : "owns"
    documents ||--o| resources : "indexed as"
    subjects ||--o{ topics : "contains"
    topics ||--o{ subtopics : "contains"
    subjects ||--o{ resources : "categorises"
    topics ||--o{ resources : "categorises"
    subtopics ||--o{ resources : "categorises"
    resources ||--o{ resource_bookmarks : "bookmarked in"
    resources ||--o{ resource_views : "viewed in"
    resources ||--o{ resource_history : "tracked in"
    resources ||--o{ resource_recommendations : "suggested in"

    documents {
        uuid id PK
        uuid owner_id FK
        text title
        text storage_path
        text mime_type
        bool is_starred
        timestamptz deleted_at
    }
    resources {
        uuid id PK
        uuid user_id FK
        uuid document_id FK
        text share_scope
        text ai_status
    }
```

`subjects`, `topics`, `subtopics` and `resource_tags` are **shared reference
data** — readable by any authenticated user by design.

## AI Workspace

```mermaid
erDiagram
    documents ||--o{ workspace_outputs : "generates"
    documents ||--o{ workspace_notes : "annotated by"
    documents ||--o{ workspace_comments : "discussed in"
    documents ||--o{ document_annotations : "highlighted in"
    documents ||--o| workspace_progress : "tracked by"
    documents ||--o{ tutor_sessions : "tutored in"
    documents ||--o| learning_progress : "progressed in"
    workspace_sessions ||--o{ workspace_comments : "scopes"
    workspace_comments ||--o{ workspace_comments : "replies to"

    workspace_outputs {
        uuid document_id FK
        uuid user_id FK
        text action "summary|notes|questions|flashcards|learning_hub|ai_tutor|quiz|quiz_results"
        jsonb content
    }
    tutor_sessions {
        uuid id PK
        uuid document_id FK
        text mode "explain|socratic|practice|doubt|viva_lite"
        jsonb messages "max 1MB"
        jsonb misconceptions "max 100KB"
    }
```

`workspace_outputs` is unique on `(document_id, user_id, action)` — it is the AI
output cache, so regeneration overwrites rather than accumulates.

`workspace_sessions.document_ids` is a `uuid[]` rather than a join table:
sessions are small, per-user, and always read whole.

## Planner, papers and dashboard

```mermaid
erDiagram
    profiles ||--o{ academic_tasks : "plans"
    documents ||--o{ academic_tasks : "linked to"
    profiles ||--o{ previous_papers : "uploads"
    profiles ||--o{ generated_papers : "generates"
    profiles ||--o{ recommendations : "receives"
    profiles ||--o{ study_sessions : "logs"
    profiles ||--o{ student_metrics : "measured by"
    dashboard_templates ||--o{ dashboard_settings : "defaults for"

    academic_tasks {
        uuid id PK
        uuid user_id FK
        date task_date
        text recurring "none|daily|weekly"
        uuid template_id FK "self-reference"
        timestamptz due_at "nullable"
    }
    previous_papers {
        uuid id PK
        uuid owner_id FK
        text subject
        int download_count
    }
```

`previous_papers` is the **community hub** — readable across users by design;
writes remain owner-only.

`academic_tasks.template_id` self-references: a recurring task is a template row
whose instances point back at it, guarded by a unique index on
`(template_id, task_date)`.

## Storage

| Bucket | Public | Limit | Access |
|---|---|---|---|
| `vault` | No | 100 MB | Owner only, by folder prefix `{uid}/...` |
| `papers` | No | 50 MB | Any authenticated user may read; write/delete owner-only |
