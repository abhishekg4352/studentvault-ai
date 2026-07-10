"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  NotepadText,
  AlertTriangle,
  RefreshCw,
  ListChecks,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useWorkspace } from "@/hooks/useWorkspace";
import type { NotesResult, NotesSection } from "@/types/workspace";

function NotesSkeleton() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 px-4 py-6 sm:px-6">
      {[0, 1, 2, 3].map((i) => (
        <Card key={i}>
          <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
            <ListChecks className="h-4 w-4 text-primary" />
            <CardTitle className="h-5 w-40 animate-pulse rounded bg-muted" />
          </CardHeader>
          <CardContent className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-10/12" />
            <Skeleton className="h-4 w-9/12" />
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

function SectionCard({ section, index }: { section: NotesSection; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: index * 0.04 }}
    >
      <Card>
        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
          <ListChecks className="h-4 w-4 text-primary" />
          <CardTitle className="text-base">{section.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2 text-sm">
            {section.bullets.map((bullet, i) => (
              <li key={i} className="flex gap-2">
                <span className="mt-2 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span className="leading-relaxed">{bullet}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function NotesView({ data }: { data: NotesResult }) {
  if (!data.sections || data.sections.length === 0) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center gap-3 py-16 text-center">
        <div className="rounded-full bg-muted p-3 text-muted-foreground">
          <NotepadText className="h-5 w-5" />
        </div>
        <p className="text-sm text-muted-foreground">
          No structured notes were generated for this document.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-3xl gap-4 px-4 py-6 sm:px-6">
      {data.sections.map((section, i) => (
        <SectionCard key={`${section.title}-${i}`} section={section} index={i} />
      ))}
    </div>
  );
}

export function NotesTab() {
  const { runNotes, outputs } = useWorkspace();
  const cell = outputs.notes;

  useEffect(() => {
    if (cell.status === "idle") {
      void runNotes();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (cell.status === "loading" || cell.status === "idle") {
    return <NotesSkeleton />;
  }

  if (cell.status === "error") {
    return (
      <ErrorState
        message={cell.error ?? "Failed to generate notes"}
        onRetry={() => {
          void runNotes({ regenerate: true });
        }}
      />
    );
  }

  if (cell.status === "ready" && cell.data) {
    return <NotesView data={cell.data} />;
  }

  return null;
}
