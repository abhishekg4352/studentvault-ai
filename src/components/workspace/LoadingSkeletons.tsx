"use client";

import { BookOpen, Lightbulb, GraduationCap, HelpCircle, ListChecks } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

interface SectionSkeletonProps {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  lines?: number;
}

function SectionSkeleton({ icon: Icon, title, lines = 3 }: SectionSkeletonProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-3">
        <Icon className="h-4 w-4 text-primary" />
        <CardTitle className="text-base">{title}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {Array.from({ length: lines }).map((_, i) => (
          <Skeleton key={i} className={`h-4 ${i === 0 ? "w-full" : i === 1 ? "w-11/12" : "w-10/12"}`} />
        ))}
      </CardContent>
    </Card>
  );
}

export function SummarySkeleton() {
  return (
    <div className="grid gap-4">
      <SectionSkeleton icon={BookOpen} title="Summary" />
      <SectionSkeleton icon={Lightbulb} title="Key Concepts" lines={4} />
      <SectionSkeleton icon={GraduationCap} title="Important Exam Topics" lines={3} />
      <SectionSkeleton icon={HelpCircle} title="Practice Questions" lines={3} />
    </div>
  );
}

export function NotesSkeleton() {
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

export function QuestionsSkeleton() {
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

export function FlashcardsSkeleton() {
  return (
    <div className="mx-auto grid max-w-3xl gap-4 px-4 py-6 sm:px-6">
      {[0, 1, 2].map((i) => (
        <Card key={i}>
          <CardContent className="space-y-3 p-6">
            <Skeleton className="h-6 w-3/4" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-9/12" />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}

export function ChatSkeleton() {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6">
      {/* Message bubbles */}
      <div className="flex justify-start">
        <div className="w-3/4 space-y-2 rounded-2xl rounded-bl-sm bg-muted p-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-3/4" />
        </div>
      </div>
      <div className="flex justify-end">
        <div className="w-2/3 space-y-2 rounded-2xl rounded-br-sm bg-primary/10 p-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-4/5" />
        </div>
      </div>
      <div className="flex justify-start">
        <div className="w-4/5 space-y-2 rounded-2xl rounded-bl-sm bg-muted p-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-10/12" />
          <Skeleton className="h-4 w-11/12" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      {/* Input bar placeholder */}
      <div className="mt-auto flex items-center gap-2 rounded-xl border bg-background p-3">
        <Skeleton className="h-9 flex-1 rounded-md" />
        <Skeleton className="h-9 w-9 rounded-md" />
      </div>
    </div>
  );
}

export function TutorSkeleton() {
  return (
    <div className="mx-auto flex h-full max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6">
      {/* Mode selector pills */}
      <div className="flex items-center gap-2">
        {["Explain", "Socratic", "Practice", "Doubt"].map((mode) => (
          <Skeleton key={mode} className="h-8 w-20 rounded-full" />
        ))}
      </div>
      {/* Messages */}
      <div className="flex justify-start">
        <div className="w-3/4 space-y-2 rounded-2xl rounded-bl-sm bg-muted p-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-10/12" />
        </div>
      </div>
      <div className="flex justify-end">
        <div className="w-2/3 space-y-2 rounded-2xl rounded-br-sm bg-primary/10 p-4">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </div>
      {/* Input bar */}
      <div className="mt-auto flex items-center gap-2 rounded-xl border bg-background p-3">
        <Skeleton className="h-9 flex-1 rounded-md" />
        <Skeleton className="h-9 w-9 rounded-md" />
      </div>
    </div>
  );
}
