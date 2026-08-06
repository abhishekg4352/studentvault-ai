"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Archive, Check, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { deleteTask } from "@/lib/tasks/actions";
import {
  daysBetween,
  formatTime,
  localDateStr,
  type SimpleTask,
} from "@/lib/tasks/types";

interface PreviousTasksProps {
  tasks: SimpleTask[];
}

function dayLabel(date: string): string {
  const diff = daysBetween(date, localDateStr());
  if (diff === 1) return "Yesterday";
  if (diff <= 6) return `${diff} days ago`;
  return date;
}

export function PreviousTasks({ tasks }: PreviousTasksProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, SimpleTask[]>();
    for (const t of tasks) {
      if (!map.has(t.task_date)) map.set(t.task_date, []);
      map.get(t.task_date)!.push(t);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [tasks]);

  if (grouped.length === 0) return null;

  const doneCount = tasks.filter((t) => t.status === "completed").length;

  async function handleDelete(task: SimpleTask) {
    if (!confirm(`Delete "${task.title}" from previous tasks?`)) return;
    await deleteTask(task.id);
    router.refresh();
  }

  return (
    <div className="rounded-xl border border-border/50 bg-background/40 p-4 backdrop-blur-md">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between"
        aria-expanded={open}
      >
        <div className="flex items-center gap-2">
          <Archive className="h-4 w-4 text-muted-foreground" />
          <h2 className="text-sm font-semibold">Previous Tasks</h2>
          <Badge
            variant="secondary"
            className="bg-muted/60 px-2 py-0 text-[11px] font-normal text-muted-foreground"
          >
            {doneCount}/{tasks.length} done · last 7 days
          </Badge>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 text-muted-foreground transition-transform",
            open && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="previous"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="mt-3 space-y-4">
              {grouped.map(([date, dayTasks]) => (
                <div key={date}>
                  <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                    {dayLabel(date)}
                  </p>
                  <div className="space-y-1.5">
                    {dayTasks.map((t) => {
                      const done = t.status === "completed";
                      return (
                        <div
                          key={t.id}
                          className={cn(
                            "group flex items-center gap-2 rounded-lg border px-3 py-2 text-sm",
                            done
                              ? "border-emerald-500/20 bg-emerald-500/5"
                              : "border-red-500/20 bg-red-500/5"
                          )}
                        >
                          {done ? (
                            <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                          ) : (
                            <X className="h-4 w-4 shrink-0 text-red-500" />
                          )}
                          <span
                            className={cn(
                              "flex-1 truncate",
                              done && "line-through text-muted-foreground"
                            )}
                          >
                            {t.title}
                          </span>
                          {t.due_at && (
                            <span className="text-xs text-muted-foreground">
                              {formatTime(t.due_at)}
                            </span>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {done ? "done" : "missed"}
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(t)}
                            aria-label="Delete from previous tasks"
                            className="h-6 w-6 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
