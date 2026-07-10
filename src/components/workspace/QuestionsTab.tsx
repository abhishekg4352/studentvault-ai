"use client";

import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ListChecks,
  AlertTriangle,
  RefreshCw,
  Eye,
  EyeOff,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useWorkspace } from "@/hooks/useWorkspace";
import type { Question, QuestionsResult } from "@/types/workspace";

function QuestionsSkeleton() {
  return (
    <div className="mx-auto grid max-w-3xl gap-3 px-4 py-6 sm:px-6">
      {[0, 1, 2, 3, 4].map((i) => (
        <Card key={i}>
          <CardHeader className="pb-3">
            <CardTitle className="h-5 w-3/4 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-10/12" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 py-16 text-center">
      <div className="rounded-full bg-destructive/10 p-3 text-destructive">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <p className="text-sm text-destructive">{message}</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="mr-2 h-4 w-4" />
        Retry
      </Button>
    </div>
  );
}

function QuestionCard({ item, index }: { item: Question; index: number }) {
  const [revealed, setRevealed] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.04 }}
    >
      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3 space-y-0 pb-3">
          <div className="flex gap-3">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
              {index + 1}
            </span>
            <CardTitle className="text-base font-medium leading-snug">
              {item.question}
            </CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setRevealed((v) => !v)}
            aria-pressed={revealed}
            className="shrink-0"
          >
            {revealed ? (
              <>
                <EyeOff className="mr-1 h-4 w-4" />
                Hide
              </>
            ) : (
              <>
                <Eye className="mr-1 h-4 w-4" />
                Reveal
              </>
            )}
          </Button>
        </CardHeader>
        <AnimatePresence initial={false}>
          {revealed && (
            <motion.div
              key="answer"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.18 }}
            >
              <CardContent className="pt-0">
                <div
                  className={cn(
                    "rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-sm leading-relaxed"
                  )}
                >
                  <span className="mr-2 text-xs font-semibold uppercase tracking-wide text-primary">
                    Answer
                  </span>
                  {item.answer}
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

function QuestionsView({ data }: { data: QuestionsResult }) {
  if (!data.questions || data.questions.length === 0) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 py-16 text-center">
        <div className="rounded-full bg-muted p-3 text-muted-foreground">
          <ListChecks className="h-5 w-5" />
        </div>
        <p className="text-sm text-muted-foreground">
          No practice questions were generated for this document.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-3 px-4 py-6 sm:px-6">
      {data.questions.map((q, i) => (
        <QuestionCard key={`${q.question.slice(0, 32)}-${i}`} item={q} index={i} />
      ))}
    </div>
  );
}

export function QuestionsTab() {
  const { runQuestions, outputs } = useWorkspace();
  const cell = outputs.questions;

  useEffect(() => {
    if (cell.status === "idle") {
      void runQuestions();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (cell.status === "loading" || cell.status === "idle") {
    return <QuestionsSkeleton />;
  }

  if (cell.status === "error") {
    return (
      <ErrorState
        message={cell.error ?? "Failed to generate questions"}
        onRetry={() => {
          void runQuestions({ regenerate: true });
        }}
      />
    );
  }

  if (cell.status === "ready" && cell.data) {
    return <QuestionsView data={cell.data} />;
  }

  return null;
}
