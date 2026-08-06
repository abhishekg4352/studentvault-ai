"use client";

import { useEffect, useMemo } from "react";
import {
  AlertTriangle,
  RefreshCw,
  Sparkles,
  Target,
  Trophy,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { QUIZ_DEFAULTS } from "@/lib/quiz/constants";
import { scoreAttempt, formatAccuracy } from "@/lib/quiz/scoring";
import type { QuizAttempt } from "@/lib/quiz/types";
import { useQuizContext } from "./QuizProvider";
import { QuizCard } from "./QuizCard";

const TOPIC_TONE: Record<string, string> = {
  easy: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  hard: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

const ACTION_LABEL: Record<string, string> = {
  review_notes: "Review notes",
  practice_more: "Practice more",
  read_summary: "Read summary",
};

export function QuizResults() {
  const { payload, answers, startedAt, completedAt, reset, fetchQuiz, documentId } =
    useQuizContext();

  const attempt: QuizAttempt | null = useMemo(() => {
    if (!payload || !startedAt) return null;
    return {
      answers,
      startedAt,
      completedAt: completedAt ?? new Date().toISOString(),
    };
  }, [payload, answers, startedAt, completedAt]);

  // Save quiz results to database for tutor personalization
  useEffect(() => {
    if (!payload || !attempt || !documentId) return;

    const saveResults = async () => {
      try {
        await fetch(`/api/quiz/${documentId}/results`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ attempt, payload }),
        });
      } catch (error) {
        console.error("Failed to save quiz results:", error);
      }
    };

    void saveResults();
  }, [payload, attempt, documentId]);

  if (!payload || !attempt) return null;

  const result = scoreAttempt(payload, attempt);
  const passed = result.accuracy >= QUIZ_DEFAULTS.passingScore;

  return (
    <QuizCard>
      <div className="flex flex-col gap-6">
        <header className="flex flex-col items-center gap-3 text-center">
          <div
            className={cn(
              "rounded-full p-3",
              passed ? "bg-emerald-500/10" : "bg-amber-500/10"
            )}
          >
            {passed ? (
              <Trophy className="h-6 w-6 text-emerald-700 dark:text-emerald-400" />
            ) : (
              <Target className="h-6 w-6 text-amber-700 dark:text-amber-400" />
            )}
          </div>
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              {passed ? "Nice work!" : "Keep practicing"}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You scored{" "}
              <span className="font-semibold text-foreground">
                {result.totalCorrect} / {result.totalQuestions}
              </span>{" "}
              ({formatAccuracy(result.accuracy)})
            </p>
          </div>
        </header>

        <div className="rounded-xl border border-border/50 bg-background/60 p-4">
          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Overall</span>
            <span className="font-medium">
              {result.totalCorrect} of {result.totalQuestions}
            </span>
          </div>
          <Progress value={result.accuracy * 100} />
        </div>

        {result.topicScores.length > 0 && (
          <section>
            <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              By topic
            </h3>
            <div className="flex flex-col gap-2">
              {result.topicScores.map((s) => {
                const tone = TOPIC_TONE[s.difficulty] ?? TOPIC_TONE.medium;
                return (
                  <div
                    key={s.topic}
                    className="rounded-xl border border-border/50 bg-background/40 p-3"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{s.topic}</span>
                        <Badge variant="outline" className={cn("text-[10px]", tone)}>
                          {s.difficulty}
                        </Badge>
                      </div>
                      <span className="text-muted-foreground">
                        {s.correct} / {s.total} · {formatAccuracy(s.accuracy)}
                      </span>
                    </div>
                    <Progress value={s.accuracy * 100} />
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {result.weakTopics.length > 0 && (
          <section className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-rose-700 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
              Weak topics to review
            </h3>
            <ul className="flex flex-col gap-1.5 text-sm">
              {result.weakTopics.map((w) => (
                <li
                  key={w.topic}
                  className="flex items-center justify-between gap-2"
                >
                  <span>
                    <span className="font-medium">{w.topic}</span>{" "}
                    <span className="text-muted-foreground">
                      — {formatAccuracy(w.accuracy)} accuracy
                    </span>
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {ACTION_LABEL[w.suggestedAction]}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            variant="outline"
            onClick={() => void fetchQuiz({ regenerate: true })}
            className="w-full sm:w-auto"
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Retry with new questions
          </Button>
          <Button variant="ghost" onClick={reset} className="w-full sm:w-auto">
            Back to start
          </Button>
        </div>
      </div>
    </QuizCard>
  );
}
