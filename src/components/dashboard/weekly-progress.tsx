"use client";

import { motion } from "framer-motion";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/lib/utils";
import type { WeeklyDay } from "@/lib/dashboard/types";

interface WeeklyProgressProps {
  days: WeeklyDay[];
  index?: number;
}

export function WeeklyProgress({ days, index = 0 }: WeeklyProgressProps) {
  const totalMinutes = days.reduce((sum, d) => sum + d.minutes, 0);
  const avg = days.length > 0 ? Math.round(days.reduce((sum, d) => sum + d.value, 0) / days.length) : 0;

  return (
    <WidgetCard
      title="Weekly Progress"
      subtitle={
        totalMinutes > 0
          ? `${totalMinutes >= 60 ? `${Math.round(totalMinutes / 60)}h ${totalMinutes % 60}m` : `${totalMinutes}m`} studied`
          : "Last 7 days"
      }
      icon="BarChart3"
      accent="from-teal-500 to-emerald-600"
      index={index}
    >
      {days.length === 0 || avg === 0 ? (
        <EmptyState
          icon="BarChart3"
          title="A quiet week"
          description="Complete tasks, take quizzes or run focus sessions — your weekly rhythm will appear here."
          actionLabel="Start a focus session"
          actionHref="/tools/pomodoro"
          className="py-7"
        />
      ) : (
        <div>
          <div className="mb-4 flex items-end gap-2">
            <p className="text-2xl font-bold tabular-nums">{avg}%</p>
            <p className="pb-0.5 text-xs text-muted-foreground">average activity</p>
          </div>
          <div className="flex h-28 items-end justify-between gap-2">
            {days.map((day, i) => (
              <div
                key={day.date}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className="text-[9px] font-semibold tabular-nums text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100">
                  {day.minutes > 0 ? `${day.minutes}m` : ""}
                </span>
                <div className="flex h-16 w-full items-end rounded-lg bg-muted/50">
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(day.value, day.value === 0 ? 4 : 0)}%` }}
                    transition={{ duration: 0.6, delay: i * 0.05, ease: "easeOut" }}
                    className={cn(
                      "w-full rounded-lg bg-gradient-to-t transition-opacity",
                      day.value === 0
                        ? "bg-muted"
                        : "from-teal-500/70 to-emerald-500 opacity-80 group-hover:opacity-100"
                    )}
                  />
                </div>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    day.value > 0 ? "text-foreground/70" : "text-muted-foreground/50"
                  )}
                >
                  {day.day}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </WidgetCard>
  );
}
