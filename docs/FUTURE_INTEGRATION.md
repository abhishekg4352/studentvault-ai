# Future Integration Backlog

Code that is **unreachable but deliberately retained**.

Sprint Alpha removed superseded duplicate implementations. It did **not** remove
incomplete product features, shared hooks, utilities, or shared types, on the
principle that:

> Unreachable ≠ dead. A feature that was built but never wired up is incomplete
> work with a place on the roadmap. A component replaced by a newer one is a
> duplicate. Only the second kind gets deleted.

Everything below is unreachable from all 69 Next.js entry points, verified by
transitive analysis following static and dynamic imports. Each entry records why
it is unreachable and what would reconnect it.

## Incomplete product features

### `components/dashboard/StudentLifeGuide.tsx` — 1,818 lines
Career guidance UI. Never wired into `widget-registry.tsx`, so
`DashboardDefinitionView` cannot render it.
**Reconnect during:** Dashboard Epic. Register it as a widget, add a row to the
dashboard template, then decompose — at 1,818 lines it is the largest file in the
repo and should become a layout plus focused children (career selector, timeline,
roadmap, salary insights, header, search) rather than being split arbitrarily.
**Blocked on:** the widget registry rebuild.

### `components/shared/PomodoroWidget.tsx` — 304 lines
Dashboard widget for the Pomodoro timer, added in `97ddc49` alongside the sidebar
entry, but never registered as a widget.
**Note:** the standalone `/tools/pomodoro` page is live and unaffected — only the
dashboard widget is unwired.
**Reconnect during:** Dashboard Epic, with the widget registry.

### `components/dashboard/WeakTopicsCard.tsx` — 111 lines
Renders weak topics from quiz accuracy. The widget registry has no `weak-topics`
id, so there is no live equivalent — this is a gap, not a duplicate.
**Reconnect during:** Dashboard Epic or Performance Analytics.

### `components/shared/StudyStreaks.tsx` — 175 lines
Streak tracking. Gamification is on the roadmap but not started.
**Reconnect during:** Gamification.

### `components/workspace/TutorTab.tsx` — 81 lines
`workspace-v2` ships `NotesPanel`, `AIChatPanel`, `MindMapPanel`, `OutlinePanel`,
`CommentsPanel` and `ProgressPanel` — but **no tutor panel**. The AI Tutor has no
surface inside the v2 workspace shell.
**Reconnect during:** AI Tutor work — this is a genuine feature gap in v2.

### `components/workspace/LearningHubTab.tsx` — 10 lines
Thin wrapper. `/workspace/[id]/learning` is a live dedicated route, so this may be
a duplicate; the file is too small to be sure of intent.
**Action:** decide during workspace consolidation.

## Shared hooks, utilities and types — retained by policy

Never removed merely for being unreferenced.

| File | Lines | Note |
|---|---|---|
| `hooks/useWorkspace.ts` | 114 | Shared hook wrapping `WorkspaceProvider` (which is live) |
| `components/learning/hooks/useLearningHub.ts` | 8 | Shared hook |
| `components/learning/utils/progress.ts` | 3 | Utility |
| `lib/image/extract.ts` | 42 | Image text extraction utility |
| `lib/ai/providers/system.ts` | 16 | AI layer utility |
| `lib/ai/actions.ts` | 24 | Server actions — may be bound via `action={}`; needs review |
| `lib/tutor/actions.ts` | 38 | Server actions — same |
| `lib/gemini.ts` | 5 | Provider stub predating the provider abstraction |
| `lib/workspace/context-client.ts` | 17 | Workspace context helper |
| `types/result.ts` | 44 | Shared result type / extension point |
| `components/ui/tabs.tsx` | 55 | Design-system primitive — inventory, not dead code |
| `components/tutor/error.tsx` | 45 | Error boundary, not currently mounted |

## Not dead — analyzer false positives

These are unreachable from Next.js entry points **by design** and must never be
removed:

| File | Why |
|---|---|
| `src/test/server-only-stub.ts` | Referenced by `vitest.config.ts`, which the analyzer does not traverse |
| `src/types/pdf-parse.d.ts` | Ambient type declaration — never imported, required for compilation |

## Correction to commit `f900544`

That commit's message states `useVaultRowActions.ts` became unreferenced after the
vault cleanup. **That is wrong.** It is still imported — type-only — by
`vault-row-helpers.ts`, which `workspace/page.tsx` uses. The file was correctly
retained; only the message is inaccurate.

## Reproducing this list

Reachability is computed transitively from every Next.js entry point (`page`,
`layout`, `route`, `error`, `loading`, `not-found`, `middleware`), following both
static imports and dynamic `import()` specifiers. Re-run it before assuming any
file here is still unreachable.
