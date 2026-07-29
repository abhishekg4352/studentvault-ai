"use client";

import { useEffect } from "react";
import { BrainCircuit, Sparkles, Loader2, AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { QUIZ_DEFAULTS } from "@/lib/quiz/constants";
// `formatAccuracy` was unused; removed to satisfy lint rules
import { useQuizContext } from "./QuizProvider";
import { QuizCard } from "./QuizCard";

const DIFFICULTY_TONE: Record<string, string> = {
  easy: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  medium: "bg-amber-500/10 text-amber-700 dark:text-amber-400",
  hard: "bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

export function QuizWelcome() {
  const { payload, status, error, documentName, startQuiz, fetchQuiz } =
    useQuizContext();

  useEffect(() => {
    if (status === "loading" && !payload && !error) {
      void fetchQuiz();
    }
  }, [status, payload, error, fetchQuiz]);

  if (status === "loading" || (!payload && !error)) {
    return (
      <QuizCard>
        <div className="flex flex-col gap-4">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full" />
          <div className="flex gap-2">
            <Skeleton className="h-9 w-32" />
            <Skeleton className="h-9 w-24" />
          </div>
        </div>
      </QuizCard>
    );
  }

  if (error) {
    return (
      <QuizCard>
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-destructive/10 p-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-semibold">Couldn&apos;t generate quiz</h3>
            <p className="mt-1 text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              size="sm"
              className="mt-3"
              onClick={() => void fetchQuiz({ regenerate: true })}
            >
              <Loader2 className="mr-2 h-4 w-4" />
              Try again
            </Button>
          </div>
        </div>
      </QuizCard>
    );
  }

  if (!payload) return null;

  const count = payload.questions.length || QUIZ_DEFAULTS.questionCount;
  const tone = DIFFICULTY_TONE[payload.difficulty] ?? DIFFICULTY_TONE.medium;

  return (
    <QuizCard>
      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-2">
          <div className="rounded-full bg-primary/10 p-2 text-primary">
            <BrainCircuit className="h-4 w-4" />
          </div>
          <h2 className="text-lg font-semibold">Ready to test yourself?</h2>
        </div>

        <p className="text-sm text-muted-foreground">
          We&apos;ve prepared <span className="font-medium text-foreground">{count} questions</span>{" "}
          from <span className="font-medium text-foreground">{documentName}</span>.
          Answer at your own pace — we&apos;ll time each question at{" "}
          <span className="font-medium text-foreground">
            {QUIZ_DEFAULTS.timerSeconds}s
          </span>
          .
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className={tone}>
            <Sparkles className="mr-1 h-3 w-3" />
            {payload.difficulty[0].toUpperCase() + payload.difficulty.slice(1)}
          </Badge>
          {payload.weakTopics.length > 0 && (
            <Badge variant="outline" className="bg-rose-500/10 text-rose-700">
              Focused on: {payload.weakTopics.slice(0, 2).join(", ")}
              {payload.weakTopics.length > 2 ? "…" : ""}
            </Badge>
          )}
          {payload.truncated && (
            <Badge variant="outline" className="text-xs">
              Source truncated
            </Badge>
          )}
        </div>

        <Button onClick={startQuiz} size="lg" className="w-full sm:w-auto">
          <BrainCircuit className="mr-2 h-4 w-4" />
          Start Quiz
        </Button>
      </div>
    </QuizCard>
  );
}
