"use client";

import Link from "next/link";
import { Bot, CheckCircle2, FileText, Flame, Layers, ListChecks, Upload } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { EmptyState } from "@/components/dashboard/empty-state";
import { cn } from "@/lib/utils";
import type { ActivityItem } from "@/lib/dashboard/types";

interface RecentActivityProps {
  items: ActivityItem[];
  index?: number;
}

const KIND_META: Record<
  ActivityItem["kind"],
  { icon: typeof Upload; tint: string }
> = {
  upload: { icon: Upload, tint: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  chat: { icon: Bot, tint: "bg-violet-500/10 text-violet-600 dark:text-violet-400" },
  quiz: { icon: ListChecks, tint: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  flashcards: { icon: Layers, tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  summary: { icon: FileText, tint: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  notes: { icon: FileText, tint: "bg-teal-500/10 text-teal-600 dark:text-teal-400" },
  task_done: { icon: CheckCircle2, tint: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  focus: { icon: Flame, tint: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
};

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(diff / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "yesterday";
  return `${days}d ago`;
}

export function RecentActivity({ items, index = 0 }: RecentActivityProps) {
  return (
    <WidgetCard
      title="Recent Activity"
      subtitle="Everything you've been up to"
      icon="Activity"
      accent="from-teal-500 to-emerald-600"
      index={index}
    >
      {items.length === 0 ? (
        <EmptyState
          icon="Activity"
          title="No activity yet"
          description="Upload documents, chat with the AI tutor, take quizzes — your journey will show up here."
          actionLabel="Explore the workspace"
          actionHref="/workspace"
        />
      ) : (
        <ol className="relative space-y-1">
          {items.slice(0, 6).map((item, i) => {
            const meta = KIND_META[item.kind] ?? KIND_META.upload;
            const Icon = meta.icon;
            const inner = (
              <li className="group relative flex items-start gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-background/60">
                {i < items.length - 1 && (
                  <span className="absolute left-[22px] top-10 h-[calc(100%-28px)] w-px bg-border/60" />
                )}
                <span
                  className={cn(
                    "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
                    meta.tint
                  )}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                </div>
                <span className="shrink-0 text-[10px] font-medium text-muted-foreground/70">
                  {timeAgo(item.at)}
                </span>
              </li>
            );
            return item.href ? (
              <Link key={item.id} href={item.href} className="block">
                {inner}
              </Link>
            ) : (
              <div key={item.id}>{inner}</div>
            );
          })}
        </ol>
      )}
    </WidgetCard>
  );
}
