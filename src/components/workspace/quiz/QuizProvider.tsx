"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type { QuizAnswer, QuizPayload } from "@/lib/quiz/types";
import { markQuizCompleted } from "@/lib/quiz/completion";

export type QuizStatus = "idle" | "loading" | "active" | "review";

export interface QuizContextValue {
  documentId: string;
  documentName: string;
  payload: QuizPayload | null;
  status: QuizStatus;
  error: string | null;
  currentIndex: number;
  answers: QuizAnswer[];
  startedAt: string | null;
  completedAt: string | null;
  fetchQuiz: (opts?: { regenerate?: boolean }) => Promise<void>;
  startQuiz: () => void;
  submitAnswer: (value: string, timedOut: boolean, timeSpentMs: number) => void;
  next: () => void;
  reset: () => void;
}

const QuizContext = createContext<QuizContextValue | null>(null);

interface QuizProviderProps {
  documentId: string;
  documentName: string;
  initialPayload?: QuizPayload | null;
  children: ReactNode;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function QuizProvider({
  documentId,
  documentName,
  initialPayload,
  children,
}: QuizProviderProps) {
  const [payload, setPayload] = useState<QuizPayload | null>(
    initialPayload ?? null
  );
  const [status, setStatus] = useState<QuizStatus>(
    initialPayload ? "idle" : "loading"
  );
  const [error, setError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [completedAt, setCompletedAt] = useState<string | null>(null);

  const fetchQuiz = useCallback(
    async (opts?: { regenerate?: boolean }) => {
      setStatus("loading");
      setError(null);
      try {
        const res = await fetch(`/api/quiz/${documentId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ regenerate: opts?.regenerate === true }),
        });
        const json = (await res.json()) as
          | { ok: true; data: QuizPayload }
          | { ok: false; error: string };

        if (!res.ok || !("ok" in json) || json.ok !== true) {
          const msg = "error" in json ? json.error : `Request failed (${res.status})`;
          setError(msg);
          setStatus("idle");
          return;
        }

        setPayload(json.data);
        setStatus("idle");
        setCurrentIndex(0);
        setAnswers([]);
        setStartedAt(null);
        setCompletedAt(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error");
        setStatus("idle");
      }
    },
    [documentId]
  );

  useEffect(() => {
    if (!initialPayload) {
      void fetchQuiz();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [documentId]);

  const startQuiz = useCallback(() => {
    if (!payload || payload.questions.length === 0) return;
    setStatus("active");
    setCurrentIndex(0);
    setAnswers([]);
    setStartedAt(new Date().toISOString());
    setCompletedAt(null);
  }, [payload]);

  const submitAnswer = useCallback(
    (value: string, timedOut: boolean, timeSpentMs: number) => {
      if (!payload) return;
      const q = payload.questions[currentIndex];
      if (!q) return;

      const answer: QuizAnswer = {
        questionId: q.id,
        value,
        timeSpentMs,
        timedOut,
      };
      setAnswers((prev) => {
        const next = [...prev];
        const existingIdx = next.findIndex((a) => a.questionId === q.id);
        if (existingIdx >= 0) next[existingIdx] = answer;
        else next.push(answer);
        return next;
      });
    },
    [payload, currentIndex]
  );

  const next = useCallback(() => {
    if (!payload) return;
    setCurrentIndex((i) => {
      const isLast = i >= payload.questions.length - 1;
      if (isLast) {
        setStatus("review");
        setCompletedAt(new Date().toISOString());
        markQuizCompleted(documentId);
        return i;
      }
      return i + 1;
    });
  }, [payload, documentId]);

  const reset = useCallback(() => {
    setCurrentIndex(0);
    setAnswers([]);
    setStartedAt(null);
    setCompletedAt(null);
    setStatus(payload ? "idle" : "loading");
  }, [payload]);

  const value = useMemo<QuizContextValue>(
    () => ({
      documentId,
      documentName,
      payload,
      status,
      error,
      currentIndex,
      answers,
      startedAt,
      completedAt,
      fetchQuiz,
      startQuiz,
      submitAnswer,
      next,
      reset,
    }),
    [
      documentId,
      documentName,
      payload,
      status,
      error,
      currentIndex,
      answers,
      startedAt,
      completedAt,
      fetchQuiz,
      startQuiz,
      submitAnswer,
      next,
      reset,
    ]
  );

  return <QuizContext.Provider value={value}>{children}</QuizContext.Provider>;
}

export function useQuizContext(): QuizContextValue {
  const ctx = useContext(QuizContext);
  if (!ctx) throw new Error("useQuizContext must be used within QuizProvider");
  return ctx;
}

export { generateId };
