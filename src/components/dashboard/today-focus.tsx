"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { AlertTriangle, BookOpen, Calendar, Flame, Target, Trophy } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/lib/utils";
import type { FocusItem } from "@/lib/dashboard/types";

interface TodayFocusProps {
  items: FocusItem[];
  index?: number;
}

const KIND_ICON: Record<FocusItem["kind"], typeof BookOpen> = {
  task: Calendar,
  exam: Trophy,
  weak_topic: AlertTriangle,
  quiz: Target,
  document: BookOpen,
  streak: Flame,
};

const URGENCY_BADGE: Record<FocusItem["urgency"], string> = {
  high: "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20",
  medium: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20",
  low: "bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20",
};

const URGENCY_DOT: Record<FocusItem["urgency"], string> = {
  high: "bg-rose-500",
  medium: "bg-amber-500",
  low: "bg-sky-500",
};

export function TodayFocus({ items, index = 0 }: TodayFocusProps) {
  return (
    <WidgetCard
      title="Today's Focus"
      subtitle="Prioritized for you"
      icon="Target"
      accent="from-amber-500 to-orange-600"
      index={index}
    >
      {items.length === 0 ? (
        <EmptyState
          icon="CalendarClock"
          title="Nothing on your plate"
          description="Add a task, upload a PDF, or start a focus session — your focus list will light up."
          actionLabel="Open planner"
          actionHref="/tasks"
          className="py-8"
        />
      ) : (
        <ul className="space-y-2.5">
          {items.map((item, i) => {
            const Icon = KIND_ICON[item.kind] ?? BookOpen;
            const inner = (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.3, delay: i * 0.06 }}
                className="group flex items-center gap-3 rounded-2xl border border-border/50 bg-background/40 px-3.5 py-3 transition-all duration-200 hover:border-transparent hover:bg-background/70 hover:shadow-md"
              >
                <span
                  className={cn(
                    "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl",
                    URGENCY_BADGE[item.urgency]
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.description}</p>
                </div>
                <span className="flex shrink-0 items-center gap-1.5 rounded-full border border-border/60 px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                  <span className={cn("h-1.5 w-1.5 rounded-full", URGENCY_DOT[item.urgency])} />
                  {item.timeLabel ?? item.urgency}
                </span>
              </motion.li>
            );
            return item.href ? (
              <Link key={item.id} href={item.href} className="block">
                {inner}
              </Link>
            ) : (
              <div key={item.id}>{inner}</div>
            );
          })}
        </ul>
      )}
    </WidgetCard>
  );
}
