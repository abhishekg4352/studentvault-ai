"use client";

import { useWorkspaceContext } from "@/components/workspace/WorkspaceProvider";

import type {
  FlashcardsResult,
  NotesResult,
  QuestionsResult,
  RunActionOptions,
  SummaryResult,
  WorkspaceAction,
  WorkspaceDocument,
  WorkspaceOutputs,
  WorkspaceTabId,
} from "@/types/workspace";

export interface UseWorkspaceApi {
  document: WorkspaceDocument;

  activeTab: WorkspaceTabId;
  setActiveTab: (tab: WorkspaceTabId) => void;

  outputs: WorkspaceOutputs;

  isActionReady: (action: WorkspaceAction) => boolean;

  getAction: <T>(
    action: WorkspaceAction
  ) => T | undefined;

  resetAction: (
    action: WorkspaceAction
  ) => void;

  runSummary(
    opts?: RunActionOptions
  ): Promise<{
    ok: boolean;
    data?: SummaryResult;
    error?: string;
  }>;

  runNotes(
    opts?: RunActionOptions
  ): Promise<{
    ok: boolean;
    data?: NotesResult;
    error?: string;
  }>;

  runQuestions(
    opts?: RunActionOptions
  ): Promise<{
    ok: boolean;
    data?: QuestionsResult;
    error?: string;
  }>;

  runFlashcards(
    opts?: RunActionOptions
  ): Promise<{
    ok: boolean;
    data?: FlashcardsResult;
    error?: string;
  }>;
}

export function useWorkspace(): UseWorkspaceApi {
  const ctx = useWorkspaceContext();

  async function wrap<T>(
    action: WorkspaceAction,
    opts?: RunActionOptions
  ) {
    const result = await ctx.runAction<T>(action, opts);

    if (result.ok) {
      return {
        ok: true,
        data: result.data,
      };
    }

    return {
      ok: false,
      error: result.error,
    };
  }

  return {
    document: ctx.document,

    activeTab: ctx.activeTab,
    setActiveTab: ctx.setActiveTab,

    outputs: ctx.outputs,

    isActionReady: ctx.isActionReady,
    getAction: ctx.getAction,
    resetAction: ctx.resetAction,

    runSummary: (opts) =>
      wrap<SummaryResult>("summary", opts),

    runNotes: (opts) =>
      wrap<NotesResult>("notes", opts),

    runQuestions: (opts) =>
      wrap<QuestionsResult>("questions", opts),

    runFlashcards: (opts) =>
      wrap<FlashcardsResult>("flashcards", opts),
  };
}