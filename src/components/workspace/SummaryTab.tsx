"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  Lightbulb,
  GraduationCap,
  HelpCircle,
  AlertTriangle,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useWorkspaceContext } from "./WorkspaceProvider";
import { ErrorState } from "./ErrorState";
import { SummarySkeleton } from "./LoadingSkeletons";
import type { SummaryResult } from "@/types/workspace";

function SummaryView({ data }: { data: SummaryResult }) {
  const {
    summary,
    keyConcepts,
    examTopics,
    practiceQuestions,
    truncated,
    sourceChars,
  } = data;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="mx-auto grid max-w-3xl gap-4 px-4 py-6 sm:px-6"
    >
      {truncated && (
        <div className="flex items-start gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-sm text-amber-700 dark:text-amber-400">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Source text was truncated from {sourceChars.toLocaleString()} characters
            to fit the model context. Results may be incomplete for very long PDFs.
          </span>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
          <BookOpen className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Summary</CardTitle>
        </CardHeader>
        <CardContent>
          {summary ? (
            <p className="whitespace-pre-wrap text-sm leading-relaxed">
              {summary}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">No summary returned.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
          <Lightbulb className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Key Concepts</CardTitle>
        </CardHeader>
        <CardContent>
          {keyConcepts.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {keyConcepts.map((c, i) => (
                <Badge key={i} variant="secondary" className="text-xs">
                  {c}
                </Badge>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No key concepts returned.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
          <GraduationCap className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Important Exam Topics</CardTitle>
        </CardHeader>
        <CardContent>
          {examTopics.length > 0 ? (
            <ul className="space-y-1.5 text-sm">
              {examTopics.map((t, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-primary">•</span>
                  <span>{t}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No exam topics returned.</p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
          <HelpCircle className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">Practice Questions</CardTitle>
        </CardHeader>
        <CardContent>
          {practiceQuestions.length > 0 ? (
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              {practiceQuestions.map((q, i) => (
                <li key={i} className="leading-relaxed">
                  {q}
                </li>
              ))}
            </ol>
          ) : (
            <p className="text-sm text-muted-foreground">No practice questions returned.</p>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
}

export function SummaryTab() {
  const { outputs, runAction } = useWorkspaceContext();
  const cell = outputs.summary;

  useEffect(() => {
    if (cell.status === "idle") {
      void runAction("summary");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (cell.status === "loading" || cell.status === "idle") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <SummarySkeleton />
      </div>
    );
  }

  if (cell.status === "error") {
    return (
      <ErrorState
        message={cell.error ?? "Failed to generate summary"}
        onRetry={() => {
          void runAction("summary", { regenerate: true });
        }}
      />
    );
  }

  if (cell.status === "ready" && cell.data) {
    return <SummaryView data={cell.data} />;
  }

  return null;
}
