### v0.9 (2026-07-29)

**Added:**

- Quiz Engine (Quiz Tab in Workspace)
- src/lib/quiz/{constants,types,timer,difficulty,scoring,generator,engine}.ts
- src/components/workspace/quiz/{QuizProvider,QuizCard,QuizWelcome,QuizActive,QuizResults,QuizTab}.tsx
- src/app/api/quiz/[id]/route.ts
- supabase/migrations/20250105000000_quiz.sql
- docs/adr/0005-quiz-engine.md

**Modified:**

- src/components/workspace/WorkspaceTabs.tsx (added quiz tab)
- src/lib/features.ts (enabled QUIZ flag)
- AI_CONTEXT/PROJECT_STATE.json (Quiz: planned → completed)
- CURRENT_TASK.md (Quiz Engine marked complete)
- MEMORY/modules.md (Quiz Engine entry added)
- MEMORY/todos.md (Quiz Engine removed from pending)

**Reason:**

- Active recall is the second-most-effective learning technique (after spaced repetition)
- Per-document generation eliminates manual question bank maintenance
- Adaptive difficulty uses existing Learning Hub confidenceMap — no new data dependency
