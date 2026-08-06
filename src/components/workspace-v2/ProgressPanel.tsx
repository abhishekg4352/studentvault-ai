"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import {
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Gauge,
  Layers,
  Target,
  TrendingUp,
} from "lucide-react";
import { useWorkspaceProgress } from "@/lib/workspace-v2/hooks";
import { cn } from "@/lib/utils";

// ============================================================================
// ProgressPanel — per-document learning progress: pages read, study time,
// topics completed, quiz best score, flashcards completed, confidence score
// and reading speed.
// ============================================================================

interface ProgressPanelProps {
  documentId: string;
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
  tint,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  sub?: string;
  tint: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-border/60 bg-card/50 p-3 backdrop-blur-sm"
    >
      <div className="flex items-center gap-2">
        <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", tint)}>
          <Icon className="h-3.5 w-3.5" />
        </span>
        <span className="text-[11px] font-medium text-muted-foreground">{label}</span>
      </div>
      <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
      {sub && <p className="text-[10px] text-muted-foreground">{sub}</p>}
    </motion.div>
  );
}

export function ProgressPanel({ documentId }: ProgressPanelProps) {
  const { progress, loading, flushTime } = useWorkspaceProgress(documentId);

  // Flush accumulated study time when the panel closes or unmounts.
  useEffect(() => {
    const flush = () => flushTime();
    window.addEventListener("beforeunload", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
    return () => {
      window.removeEventListener("beforeunload", flush);
      document.removeEventListener("visibilitychange", flush);
      flush();
    };
  }, [flushTime]);

  const hours = ((progress?.time_spent_seconds ?? 0) / 3600).toFixed(1);
  const confidence = progress?.confidence_score ?? 0;
  const quiz = progress?.quiz_best_score ?? null;
  const topics = progress?.topics_completed?.length ?? 0;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 px-1">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/10">
          <BarChart3 className="h-4 w-4 text-emerald-500" />
        </div>
        <div>
          <h3 className="text-sm font-semibold">Learning Progress</h3>
          <p className="text-[11px] text-muted-foreground">How far you&apos;ve come</p>
        </div>
      </div>

      {loading && !progress ? (
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <StatCard icon={Clock} label="Study time" value={`${hours}h`} tint="bg-sky-500/10 text-sky-500" />
            <StatCard icon={BookOpen} label="Pages read" value={String(progress?.pages_read ?? 0)} tint="bg-violet-500/10 text-violet-500" />
            <StatCard icon={Target} label="Quiz best" value={quiz != null ? `${Math.round(quiz)}%` : "—"} tint="bg-amber-500/10 text-amber-500" />
            <StatCard icon={Layers} label="Flashcards" value={String(progress?.flashcards_completed ?? 0)} tint="bg-rose-500/10 text-rose-500" />
          </div>

          {/* Confidence bar */}
          <div className="rounded-2xl border border-border/60 bg-card/50 p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Brain className="h-3.5 w-3.5 text-fuchsia-500" />
                Confidence score
              </span>
              <span className="text-xs font-semibold">{Math.round(confidence)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${confidence}%` }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                className="h-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500"
              />
            </div>
          </div>

          {/* Topics completed */}
          <div className="rounded-2xl border border-border/60 bg-card/50 p-3">
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
              Topics completed · {topics}
            </div>
            {topics === 0 ? (
              <p className="text-[11px] text-muted-foreground/70">
                Complete sections in the reader to track topics.
              </p>
            ) : (
              <div className="flex flex-wrap gap-1">
                {(progress?.topics_completed ?? []).slice(0, 8).map((t) => (
                  <span key={t} className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                    {t.length > 18 ? `${t.slice(0, 18)}…` : t}
                  </span>
                ))}
              </div>
            )}
          </div>

          {progress?.reading_speed_wpm != null && (
            <div className="flex items-center gap-2 rounded-2xl border border-border/60 bg-card/50 p-3 text-[11px] text-muted-foreground">
              <Gauge className="h-3.5 w-3.5 text-teal-500" />
              Reading speed
              <span className="font-semibold text-foreground">{Math.round(progress.reading_speed_wpm)} wpm</span>
              <TrendingUp className="ml-auto h-3.5 w-3.5 text-teal-500" />
            </div>
          )}
        </>
      )}
    </div>
  );
}
