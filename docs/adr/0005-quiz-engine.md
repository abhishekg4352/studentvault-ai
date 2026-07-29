# ADR-0005: Quiz Engine

## Status
Accepted

## Context
Students need active recall practice. Options:

1. Static question banks (Quizlet-style)
2. AI-generated per-document quiz
3. Hybrid (AI + spaced repetition)

## Decision
AI-generated per-document quiz.

## Rationale
- Zero manual setup (matches StudentVault's "one PDF → complete learning" promise)
- Adapts to Learning Hub weak topics for personalization
- Single Ollama call → no real-time latency during quiz

## Consequences
- One round-trip latency on first generate (~10–30s); cached after
- Quiz content not persisted per-attempt (MVP) — refresh reloads questions but loses answers
- Future: add `quiz_attempts` table for analytics + retry history

## Architecture
- Dedicated route `/api/quiz/[id]` (mirrors Tutor ADR-0004 pattern)
- New cache value `'quiz'` in `workspace_outputs.action` (additive CHECK extension)
- New `QuizProvider` context mirrors `TutorProvider` pattern
- Reuses `DocumentManager`, `buildDocumentContext`, `getProvider`
- No per-attempt persistence in MVP
