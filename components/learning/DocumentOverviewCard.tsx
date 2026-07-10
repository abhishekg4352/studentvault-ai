"use client";

import { motion } from "framer-motion";
import {
  Clock,
  Gauge,
  Sparkles,
  Target,
  ListTree,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

import { useLearningContext } from "@/components/learning/LearningProvider";
import { computeProgress } from "@/components/learning/utils/progress";

const DIFFICULTY_LABEL: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

const DIFFICULTY_CLASS: Record<string, string> = {
  beginner:
    "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  intermediate:
    "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  advanced:
    "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
};

export function DocumentOverviewSkeleton() {
  return (
    <Card className="border-border/60 bg-background/60 backdrop-blur-md">
      <CardHeader>
        <CardTitle className="h-5 w-40 animate-pulse rounded bg-muted" />
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </CardContent>
    </Card>
  );
}

export function DocumentOverviewCard() {
  const { hub, progress } = useLearningContext();

  if (!hub) return <DocumentOverviewSkeleton />;

  const metrics = computeProgress(progress);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
    >
      <Card className="border-border/60 bg-background/60 backdrop-blur-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Document Overview</CardTitle>
            <Badge variant="outline" className="text-[10px]">
              Learning Hub
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 lg:grid-cols-4">
          <Stat
            icon={Clock}
            label="Estimated Study"
            value={`${hub.estimatedStudyMinutes} min`}
          />
          <Stat
            icon={Gauge}
            label="Difficulty"
            value={`${DIFFICULTY_LABEL[hub.difficulty]} · ${hub.difficultyScore}/100`}
            accentClassName={DIFFICULTY_CLASS[hub.difficulty]}
          />
          <Stat
            icon={Sparkles}
            label="Study Readiness"
            value={`${hub.studyReadinessScore}%`}
          />
          <Stat
            icon={ListTree}
            label="Topics Covered"
            value={String(hub.topicsCovered)}
          />
          <div className="lg:col-span-4">
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 text-muted-foreground">
                <Target className="h-3 w-3" />
                Learning Progress
              </span>
              <span className="font-medium">
                {metrics.completedCount}/{metrics.totalCount} · {metrics.percent}%
              </span>
            </div>
            <Progress value={metrics.percent} aria-label="Learning progress" />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  accentClassName,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  accentClassName?: string;
}) {
  return (
    <div
      className={`rounded-lg border bg-background/40 p-4 ${
        accentClassName ?? "border-border/60"
      }`}
    >
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="h-3 w-3" />
        {label}
      </div>
      <div className="mt-1 text-lg font-semibold">{value}</div>
    </div>
  );
}
