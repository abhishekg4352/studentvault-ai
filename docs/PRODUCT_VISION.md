# Product Vision

## What StudentVault AI is

An **AI-powered lifelong learning operating system**.

One account follows a user across their entire educational and professional life:

```
Class 6 → 7 → 8 → 9 → 10 → 11 → 12
        → JEE / NEET / competitive exams
        → College
        → Placements
        → Working professional
```

The platform evolves with the user. The user never switches platforms.

## What it is not

- Not a PDF storage app
- Not a note-taking app
- Not another LMS

Those are features of the product, never the product itself. If a proposed feature
only makes sense for one of those framings, it is probably the wrong feature.

## Mission

Build the world's most intelligent personalized education platform.

## The personalization pillars

Every user receives a personalized:

| Pillar | Adapts to |
|---|---|
| Dashboard | Education level, subjects, current focus |
| AI Tutor | Comprehension, misconceptions, preferred mode |
| Resources | Curriculum, board, stream, exam |
| Study Planner | Deadlines, workload, pace |
| Workspace | Document, progress, learning stage |
| Recommendations | Weak topics, activity, goals |
| Analytics | History, trajectory |

Everything adapts automatically from the student profile. Nothing is hardcoded.

## Core principles

1. **The profile is the root.** Personalization is only as good as the profile
   behind it. See `DATABASE.md` for the profile model.
2. **Continuity over sessions.** The product's unique value is a decade of context,
   not a single study session. Never design something that discards history.
3. **Database-driven, never hardcoded.** Curriculum, subjects, and templates live in
   data so new boards, streams, and exams ship without a deploy.
4. **Adapt, don't ask.** Prefer inferring from profile and behaviour over adding
   another form field.

## Users

- **Primary** — students, Class 6 through working professional.
- **Secondary (roadmap)** — teachers, parents, recruiters.

### Age is a first-class concern

The product deliberately serves users **under 13**. This is a defining
architectural constraint, not a legal footnote:

- Consent and age state must be modeled explicitly (see `SECURITY.md`).
- Behavioural tracking, recommendations, gamification, and any future marketplace
  or advertising surface must respect minor status.
- Parent/guardian relationships are a domain concept the schema must support.

Design every personalization feature so it can be **degraded gracefully** when
consent is absent.

## Non-goals

- Becoming a general-purpose chat product
- Becoming a file host
- Institution-first (B2B LMS) positioning — the account belongs to the student

## Success looks like

A student who joined in Class 6 still uses the same account as a working
professional, and the product knows enough about them to be genuinely useful at
every stage.
