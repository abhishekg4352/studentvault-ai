"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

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

const DEFAULT_ACTIVE_TAB: WorkspaceTabId = "summary";

function createInitialOutputs(): WorkspaceOutputs {
  return {
    summary: { status: "idle" },
    notes: { status: "idle" },
    questions: { status: "idle" },
    flashcards: { status: "idle" },
  };
}

interface RunActionResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

interface WorkspaceContextValue {
  document: WorkspaceDocument;
  activeTab: WorkspaceTabId;
  setActiveTab: (tab: WorkspaceTabId) => void;
  outputs: WorkspaceOutputs;
  runAction: <T>(
    action: WorkspaceAction,
    opts?: RunActionOptions
  ) => Promise<RunActionResult<T>>;
  getAction: <T>(action: WorkspaceAction) => T | undefined;
  resetAction: (action: WorkspaceAction) => void;
  isActionReady: (action: WorkspaceAction) => boolean;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

interface WorkspaceProviderProps {
  document: WorkspaceDocument;
  children: ReactNode;
  initialTab?: WorkspaceTabId;
}

export function WorkspaceProvider({
  document,
  children,
  initialTab = DEFAULT_ACTIVE_TAB,
}: WorkspaceProviderProps) {
  const [activeTab, setActiveTabState] = useState<WorkspaceTabId>(initialTab);
  const [outputs, setOutputs] = useState<WorkspaceOutputs>(
    createInitialOutputs
  );

  const inflightRef = useRef<Set<WorkspaceAction>>(new Set());

  const setActiveTab = useCallback((tab: WorkspaceTabId) => {
    setActiveTabState(tab);
  }, []);

  const resetAction = useCallback((action: WorkspaceAction) => {
    setOutputs((prev) => ({ ...prev, [action]: { status: "idle" } }));
  }, []);

  const isActionReady = useCallback(
    (action: WorkspaceAction) => outputs[action].status === "ready",
    [outputs]
  );

  const getAction = useCallback(
    <T,>(action: WorkspaceAction): T | undefined => {
      const cell = outputs[action];
      if (cell.status === "ready") {
        return cell.data as T | undefined;
      }
      return undefined;
    },
    [outputs]
  );

  const runAction = useCallback(
    async <T,>(
      action: WorkspaceAction,
      opts?: RunActionOptions
    ): Promise<RunActionResult<T>> => {
      const regenerate = opts?.regenerate === true;

      const currentCell = outputs[action];
      if (
        !regenerate &&
        currentCell.status === "ready" &&
        currentCell.data !== undefined
      ) {
        return { ok: true, data: currentCell.data as T };
      }

      if (inflightRef.current.has(action)) {
        return {
          ok: false,
          error: "This action is already in progress.",
        };
      }

      inflightRef.current.add(action);
      setOutputs((prev) => ({
        ...prev,
        [action]: { status: "loading" },
      }));

      try {
        const res = await fetch(`/api/workspace/${document.id}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action, regenerate }),
        });

        const json = (await res.json()) as
          | { ok: true; data: T }
          | { ok: false; error: string };

        if (!res.ok || !("ok" in json) || json.ok !== true) {
          const errorMessage =
            "error" in json && typeof json.error === "string"
              ? json.error
              : `Request failed (${res.status})`;
          setOutputs((prev) => ({
            ...prev,
            [action]: { status: "error", error: errorMessage },
          }));
          return { ok: false, error: errorMessage };
        }

        setOutputs((prev) => ({
          ...prev,
          [action]: { status: "ready", data: json.data },
        }));
        return { ok: true, data: json.data };
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "Unexpected error";
        setOutputs((prev) => ({
          ...prev,
          [action]: { status: "error", error: errorMessage },
        }));
        return { ok: false, error: errorMessage };
      } finally {
        inflightRef.current.delete(action);
      }
    },
    [document.id, outputs]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      document,
      activeTab,
      setActiveTab,
      outputs,
      runAction,
      getAction,
      resetAction,
      isActionReady,
    }),
    [
      document,
      activeTab,
      setActiveTab,
      outputs,
      runAction,
      getAction,
      resetAction,
      isActionReady,
    ]
  );

  return (
    <WorkspaceContext.Provider value={value}>
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspaceContext(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useWorkspaceContext must be used within a WorkspaceProvider"
    );
  }
  return ctx;
}

export type {
  FlashcardsResult,
  NotesResult,
  QuestionsResult,
  SummaryResult,
  WorkspaceAction,
  WorkspaceDocument,
  WorkspaceTabId,
};
