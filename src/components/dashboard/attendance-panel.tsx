"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/lib/utils";
import type { AttendanceSnapshot } from "@/lib/dashboard/types";

interface AttendancePanelProps {
  data: AttendanceSnapshot | null;
  index?: number;
}

export function AttendancePanel({ data, index = 0 }: AttendancePanelProps) {
  if (!data) {
    return (
      <WidgetCard
        title="Attendance"
        subtitle="Track your classes"
        icon="CalendarCheck"
        accent="from-emerald-500 to-teal-600"
        index={index}
      >
        <EmptyState
          icon="CalendarCheck"
          title="Not tracked yet"
          description="Run the attendance calculator once and your status will live here."
          actionLabel="Open calculator"
          actionHref="/tools/attendance"
          className="py-8"
        />
      </WidgetCard>
    );
  }

  const safe = data.isSafe;
  return (
    <WidgetCard
      title="Attendance"
      subtitle={safe ? "You're on track" : "Needs attention"}
      icon="CalendarCheck"
      accent={safe ? "from-emerald-500 to-teal-600" : "from-rose-500 to-pink-600"}
      index={index}
      actionLabel="Open calculator"
      actionHref="/tools/attendance"
    >
      <div className="space-y-4">
        <div>
          <div className="mb-2 flex items-end justify-between">
            <span className="text-sm text-muted-foreground">Current</span>
            <motion.span
              key={Math.round(data.currentPercent)}
              initial={{ scale: 1.15 }}
              animate={{ scale: 1 }}
              className="text-2xl font-bold tabular-nums"
            >
              {data.currentPercent.toFixed(1)}%
            </motion.span>
          </div>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${Math.min(data.currentPercent, 100)}%` }}
              transition={{ duration: 0.8, ease: "easeOut" }}
              className={cn(
                "h-full rounded-full bg-gradient-to-r",
                safe ? "from-emerald-500 to-teal-500" : "from-rose-500 to-pink-500"
              )}
            />
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">
            Required: {data.requiredPercent}%
          </p>
        </div>

        <div
          className={cn(
            "flex items-start gap-3 rounded-2xl border p-3",
            safe
              ? "border-emerald-500/20 bg-emerald-500/5"
              : "border-rose-500/20 bg-rose-500/5"
          )}
        >
          {safe ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
          ) : (
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
          )}
          <div className="min-w-0">
            <p className="text-xs font-semibold">
              {safe ? `You can miss ${data.canMiss} more classes` : `Attend ${data.needToAttend} more classes`}
            </p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              {safe
                ? "Keep it up — you have breathing room."
                : "You're below the required percentage — prioritize these classes."}
            </p>
          </div>
        </div>

        <Link
          href="/tools/attendance"
          className="block rounded-full border border-border/60 py-2 text-center text-xs font-semibold text-muted-foreground transition-all hover:border-primary/30 hover:text-primary"
        >
          Update attendance
        </Link>
      </div>
    </WidgetCard>
  );
}
