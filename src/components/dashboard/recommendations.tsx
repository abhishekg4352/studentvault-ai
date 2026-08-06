"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, RefreshCw, X } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { getIcon } from "@/components/dashboard/icon-map";
import { cn } from "@/lib/utils";
import { dismissRecommendation, refreshRecommendations } from "@/lib/dashboard/actions";
import type { Recommendation } from "@/lib/dashboard/types";

interface RecommendationsProps {
  items: Recommendation[];
  index?: number;
}

const PRIORITY_STYLES: Record<Recommendation["priority"], { dot: string; badge: string }> = {
  high: { dot: "bg-rose-500", badge: "bg-rose-500/10 text-rose-600 dark:text-rose-400" },
  medium: { dot: "bg-amber-500", badge: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  low: { dot: "bg-sky-500", badge: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
};

export function Recommendations({ items, index = 0 }: RecommendationsProps) {
  const [visible, setVisible] = useState(items);
  const [pending, startTransition] = useTransition();

  function handleDismiss(id: string) {
    setVisible((prev) => prev.filter((r) => r.id !== id));
    startTransition(async () => {
      await dismissRecommendation(id);
    });
  }

  function handleRefresh() {
    startTransition(async () => {
      await refreshRecommendations();
      // Fresh suggestions load on the next dashboard render.
      setVisible([]);
    });
  }

  return (
    <WidgetCard
      title="Recommended for You"
      subtitle="Based on your recent activity"
      icon="Sparkles"
      accent="from-violet-500 to-purple-600"
      index={index}
      onAction={handleRefresh}
      actionLabel={
        pending ? (
          <span className="inline-flex items-center gap-1">
            <RefreshCw className="h-3 w-3 animate-spin" /> Refreshing
          </span>
        ) : (
          "Refresh"
        )
      }
    >
      {visible.length === 0 ? (
        <EmptyState
          icon="Sparkles"
          title="All caught up"
          description="New recommendations will appear as you study — quizzes, weak topics and deadlines all feed in automatically."
        />
      ) : (
        <ul className="space-y-2.5">
          <AnimatePresence initial={false}>
            {visible.slice(0, 4).map((rec, i) => {
              const Icon = getIcon(rec.icon);
              const priority = PRIORITY_STYLES[rec.priority];
              return (
                <motion.li
                  key={rec.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: 24, scale: 0.96 }}
                  transition={{ duration: 0.25, delay: i * 0.05 }}
                  className="group relative rounded-2xl border border-border/50 bg-gradient-to-r from-background/60 to-transparent p-3.5 transition-all duration-200 hover:border-primary/25 hover:bg-background/80 hover:shadow-md"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                        priority.badge
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate text-sm font-semibold">{rec.title}</p>
                        <span className="flex items-center gap-1 rounded-full bg-muted/60 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-muted-foreground">
                          <span className={cn("h-1 w-1 rounded-full", priority.dot)} />
                          {rec.priority}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {rec.description}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <Link
                          href={rec.actionHref}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-primary transition-colors hover:underline"
                        >
                          {rec.actionLabel}
                          <ArrowRight className="h-3 w-3" />
                        </Link>
                        <span className="text-[10px] text-muted-foreground/70">{rec.reason}</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDismiss(rec.id)}
                      aria-label={`Dismiss ${rec.title}`}
                      className="shrink-0 rounded-full p-1 text-muted-foreground/50 opacity-0 transition-all hover:bg-muted hover:text-foreground group-hover:opacity-100"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </WidgetCard>
  );
}
