### `Quiz Engine`

- **Purpose:** AI-generated adaptive quiz per document
- **Dependencies:** `DocumentManager`, `useWorkspace`, `getProvider`, `buildDocumentContext`, Learning Hub cache (`workspace_outputs`)
- **API:** `/api/quiz/[id]` (POST, JSON, no streaming)
- **Status:** Completed (v0.9)
- **Cache:** `workspace_outputs.action = 'quiz'`
- **Question types:** MCQ, true/false, fill-in-the-blank
- **Adaptive difficulty:** Sourced from Learning Hub confidenceMap
- **Timer:** 30s per question (configurable), Date.now() deltas
- **Weak topic detection:** Topics with accuracy < 60% flagged, top 3 surfaced
- **Known Issues:** Per-attempt answers not persisted (MVP)
- **Future:** `quiz_attempts` table for retry history + analytics
