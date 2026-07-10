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

import type { LearningHubResult } from "@/lib/learning/types";
import type { SectionProgress } from "@/lib/learning/progress";

interface LearningContextValue {
  hub: LearningHubResult | null;
  isLoading: boolean;
  error: string | null;
  progress: SectionProgress;
  setHub: (hub: LearningHubResult | null) => void;
  setProgress: (progress: SectionProgress) => void;
  toggleProgress: (key: keyof SectionProgress) => void;
  build: (opts?: { regenerate?: boolean }) => Promise<void>;
}

const INITIAL_PROGRESS: SectionProgress = {
  summary: false,
  notes: false,
  flashcards: false,
  questions: false,
};

const LearningContext = createContext<LearningContextValue | null>(null);

interface LearningProviderProps {
  documentId: string;
  initialHub?: LearningHubResult | null;
  children: ReactNode;
}

export function LearningProvider({
  documentId,
  initialHub,
  children,
}: LearningProviderProps) {
  const [hub, setHub] = useState<LearningHubResult | null>(initialHub ?? null);
  const [isLoading, setIsLoading] = useState<boolean>(initialHub == null);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<SectionProgress>(INITIAL_PROGRESS);
  const inflight = useRef(false);

  const build = useCallback(
    async (opts?: { regenerate?: boolean }) => {
      if (inflight.current) return;
      inflight.current = true;
      setIsLoading(true);
      setError(null);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000); // 60s client timeout

      try {
        const res = await fetch(`/api/learning/${documentId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ regenerate: opts?.regenerate === true }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);

        const json = (await res.json()) as
          | { ok: true; data: LearningHubResult }
          | { ok: false; error: string };
        if (!res.ok || !("ok" in json) || json.ok !== true) {
          const msg = "error" in json ? json.error : `Request failed (${res.status})`;
          setError(msg);
          setHub(null);
          return;
        }
        setHub(json.data);
        setError(null);
      } catch (err) {
        clearTimeout(timeoutId);
        if ((err as Error).name === "AbortError") {
          setError("Request timed out. Please try again.");
        } else {
          setError(err instanceof Error ? err.message : "Unexpected error");
        }
      } finally {
        setIsLoading(false);
        inflight.current = false;
      }
    },
    [documentId]
  );

  const toggleProgress = useCallback((key: keyof SectionProgress) => {
    setProgress((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const value = useMemo<LearningContextValue>(
    () => ({
      hub,
      isLoading,
      error,
      progress,
      setHub,
      setProgress,
      toggleProgress,
      build,
    }),
    [hub, isLoading, error, progress, build, toggleProgress]
  );

  return (
    <LearningContext.Provider value={value}>{children}</LearningContext.Provider>
  );
}

export function useLearningContext(): LearningContextValue {
  const ctx = useContext(LearningContext);
  if (!ctx) {
    throw new Error("useLearningContext must be used within LearningProvider");
  }
  return ctx;
}
