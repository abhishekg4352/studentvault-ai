"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Bell, Check, Clock, Pencil, Repeat, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  deleteTask,
  editTask,
  markReminderFired,
  toggleDone,
} from "@/lib/tasks/actions";
import {
  formatTime,
  localDateStr,
  taskTimeToDate,
  timeOfDay,
  type RecurringOption,
  type SimpleTask,
} from "@/lib/tasks/types";
import { playReminderSound } from "@/lib/sound";

interface SimpleTaskListProps {
  tasks: SimpleTask[];
}

interface Toast {
  id: string;
  title: string;
}

interface UndoToast {
  id: string;
  kind: "success" | "error";
  taskId: string;
  old?: SimpleTask;
  message: string;
}

/** Overdue progress: at the due time it's amber, by midnight fully red. */
function overdueInfo(dueAt: string) {
  const due = new Date(dueAt).getTime();
  const now = Date.now();
  if (now < due) {
    return {
      state: "upcoming" as const,
      minutes: Math.max(1, Math.round((due - now) / 60000)),
      hue: 45,
      f: 0,
    };
  }
  const end = new Date();
  end.setHours(23, 59, 59, 999);
  const span = Math.max(1, end.getTime() - due);
  const f = Math.min(1, Math.max(0, (now - due) / span));
  return {
    state: "overdue" as const,
    minutes: Math.max(1, Math.floor((now - due) / 60000)),
    hue: Math.round(45 * (1 - f)),
    f,
  };
}

export function SimpleTaskList({ tasks }: SimpleTaskListProps) {
  const router = useRouter();
  const [items, setItems] = useState<SimpleTask[]>(tasks);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [, setTick] = useState(0); // periodic re-render keeps the red-fade fresh
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editRecurring, setEditRecurring] = useState<RecurringOption>("none");
  const [editError, setEditError] = useState<string | null>(null);
  const [undoToast, setUndoToast] = useState<UndoToast | null>(null);
  const undoTimerRef = useRef<number | null>(null);
  const firedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setItems(tasks);
    firedRef.current = new Set();
  }, [tasks]);

  // Clear the undo toast timer when the component unmounts
  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  // Ask for notification permission once
  useEffect(() => {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "default"
    ) {
      void Notification.requestPermission().catch(() => {});
    }
  }, []);

  // Poll every 20s: fire reminders for due tasks, and refresh the red-fade
  useEffect(() => {
    const check = () => {
      setTick((t) => t + 1);
      const now = Date.now();
      const dueNow = items.filter(
        (t) =>
          t.status === "pending" &&
          t.due_at &&
          new Date(t.due_at).getTime() <= now &&
          !t.reminder_fired &&
          !firedRef.current.has(t.id)
      );
      if (dueNow.length > 0) playReminderSound(); // one chime per batch, not per task
      dueNow.forEach((t) => {
        firedRef.current.add(t.id);
        const id = `${t.id}-${now}`;
        setToasts((prev) => [...prev, { id, title: t.title }]);
        window.setTimeout(() => {
          setToasts((prev) => prev.filter((x) => x.id !== id));
        }, 6500);
        if (
          typeof Notification !== "undefined" &&
          Notification.permission === "granted"
        ) {
          try {
            new Notification(`⏰ ${t.title}`, {
              body: "This task's timer is up — mark it done!",
            });
          } catch {
            // ignore
          }
        }
        void markReminderFired(t.id);
      });
    };
    check();
    const interval = window.setInterval(check, 20000);
    return () => window.clearInterval(interval);
  }, [items]);

  async function handleToggle(task: SimpleTask) {
    const completing = task.status !== "completed";
    setItems((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? {
              ...t,
              status: completing ? "completed" : "pending",
              done_on: completing ? localDateStr() : null,
            }
          : t
      )
    );
    await toggleDone(task.id);
    router.refresh();
  }

  async function handleDelete(task: SimpleTask) {
    const extra = task.template_id
      ? "\n\nThis also stops all future occurrences."
      : "";
    if (!confirm(`Delete "${task.title}"?${extra}`)) return;
    setItems((prev) => prev.filter((t) => t.id !== task.id));
    await deleteTask(task.id);
    router.refresh();
  }

  function startEdit(task: SimpleTask) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditTime(timeOfDay(task.due_at) ?? "");
    setEditRecurring(task.recurring);
    setEditError(null);
  }

  async function saveEdit(task: SimpleTask) {
    setEditError(null);
    const trimmed = editTitle.trim();
    if (!trimmed) {
      setEditError("Title is required");
      return;
    }
    const old = { ...task }; // snapshot for undo
    const dueAt = editTime ? taskTimeToDate(task.task_date, editTime) : null;

    // Optimistic: apply the edit locally right away.
    setItems((prev) =>
      prev.map((t) =>
        t.id === task.id
          ? { ...t, title: trimmed, due_at: dueAt, recurring: editRecurring }
          : t
      )
    );
    setEditingId(null);

    const result = await editTask(task.id, {
      title: trimmed,
      time: editTime || null,
      recurring: editRecurring,
    });

    if (result.error) {
      // Server rejected — roll the row back and surface the error.
      setItems((prev) => prev.map((t) => (t.id === task.id ? old : t)));
      setUndoToast({
        id: `${task.id}-${Date.now()}`,
        kind: "error",
        taskId: task.id,
        message: `Couldn't save — ${result.error}`,
      });
      scheduleUndoDismiss();
      return;
    }

    router.refresh();
    showUndo(old);
  }

  function showUndo(old: SimpleTask) {
    setUndoToast({
      id: `${old.id}-${Date.now()}`,
      kind: "success",
      taskId: old.id,
      old,
      message: `"${old.title}" updated`,
    });
    scheduleUndoDismiss();
  }

  function scheduleUndoDismiss() {
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    undoTimerRef.current = window.setTimeout(() => setUndoToast(null), 7000);
  }

  async function handleUndo(undo: UndoToast) {
    if (!undo.old) return;
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setUndoToast(null);
    const old = undo.old;

    // Optimistic restore of just the fields this edit touched, so unrelated
    // changes (e.g. marking the task done meanwhile) are left alone.
    setItems((prev) =>
      prev.map((t) =>
        t.id === undo.taskId
          ? { ...t, title: old.title, due_at: old.due_at, recurring: old.recurring }
          : t
      )
    );
    const result = await editTask(undo.taskId, {
      title: old.title,
      time: timeOfDay(old.due_at),
      recurring: old.recurring,
    });
    if (result.error) {
      // Task was deleted in the meantime — resync from the server.
      router.refresh();
      return;
    }
    router.refresh();
  }

  const pending = items.filter((t) => t.status === "pending");
  const completed = items.filter((t) => t.status === "completed");

  const renderRow = (task: SimpleTask) => {
    const info = task.due_at ? overdueInfo(task.due_at) : null;
    const isOverdue = info?.state === "overdue";

    return (
      <motion.div
        key={task.id}
        layout
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, height: 0 }}
        transition={{ duration: 0.2 }}
        className={cn(
          "group flex items-center gap-3 rounded-xl border border-l-4 bg-background/40 px-4 py-3 backdrop-blur-md transition-colors hover:bg-background/70",
          task.status === "completed" && "opacity-70"
        )}
        style={
          info?.state === "overdue"
            ? {
                borderLeftColor: `hsl(${info.hue} 85% 55%)`,
                backgroundColor: `hsla(${info.hue}, 85%, 55%, ${
                  0.04 + 0.12 * info.f
                })`,
              }
            : undefined
        }
      >
        <button
          type="button"
          onClick={() => handleToggle(task)}
          aria-label={task.status === "completed" ? "Mark as not done" : "Mark as done"}
          className="shrink-0 rounded-full p-1 transition-transform hover:scale-110"
        >
          {task.status === "completed" ? (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">
              <Check className="h-3.5 w-3.5" />
            </span>
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-muted-foreground/40 hover:border-emerald-500">
              <span className="h-2 w-2 rounded-full bg-transparent" />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          {editingId === task.id ? (
            <div className="space-y-2">
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Task name…"
                aria-label="Task name"
                className="h-9"
                maxLength={120}
              />
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  aria-label="Timer time"
                  className="h-9 w-32"
                />
                <Select
                  value={editRecurring}
                  onValueChange={(v) =>
                    setEditRecurring(v as RecurringOption)
                  }
                >
                  <SelectTrigger className="h-9 w-32" aria-label="Recurring">
                    <Repeat className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                    <SelectValue placeholder="Once" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Once</SelectItem>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                  </SelectContent>
                </Select>
                <Button size="sm" onClick={() => saveEdit(task)}>
                  Save
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setEditingId(null)}
                >
                  Cancel
                </Button>
              </div>
              {task.template_id && editRecurring === "none" && (
                <p className="text-xs text-muted-foreground">
                  Turning off recurring stops future occurrences.
                </p>
              )}
              {editError && (
                <p className="text-xs text-destructive">{editError}</p>
              )}
            </div>
          ) : (
            <>
              <p
                className={cn(
                  "truncate font-medium",
                  task.status === "completed" &&
                    "line-through text-muted-foreground"
                )}
              >
                {task.title}
              </p>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {task.due_at && (
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {formatTime(task.due_at)}
                    {info?.state === "upcoming" && (
                      <span className="text-muted-foreground/80">
                        · due in {info.minutes}m
                      </span>
                    )}
                    {isOverdue && (
                      <span
                        className="font-semibold"
                        style={{ color: `hsl(${info?.hue} 85% 50%)` }}
                      >
                        · Overdue {info?.minutes}m
                      </span>
                    )}
                  </span>
                )}
                {task.recurring === "daily" && (
                  <span className="flex items-center gap-1 text-primary">
                    <Repeat className="h-3 w-3" /> Daily
                  </span>
                )}
                {task.recurring === "weekly" && (
                  <span className="flex items-center gap-1 text-primary">
                    <Repeat className="h-3 w-3" /> Weekly
                  </span>
                )}
                {task.status === "completed" && (
                  <span className="text-emerald-600 dark:text-emerald-400">
                    Done
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => startEdit(task)}
          aria-label="Edit task"
          className="h-8 w-8 shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-primary group-hover:opacity-100"
        >
          <Pencil className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => handleDelete(task)}
          aria-label="Delete task"
          className="h-8 w-8 shrink-0 text-muted-foreground opacity-0 transition-opacity hover:text-destructive group-hover:opacity-100"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </motion.div>
    );
  };

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">
            Today ({pending.length} left)
          </h2>
          {completed.length > 0 && (
            <span className="text-xs text-muted-foreground">
              {completed.length} done
            </span>
          )}
        </div>

        <AnimatePresence initial={false}>
          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border/60 bg-background/20 p-10 text-center">
              <Check className="mx-auto h-8 w-8 text-muted-foreground/60" />
              <p className="mt-3 text-sm text-muted-foreground">
                No tasks yet today. Add one above — keep it simple! ✨
              </p>
            </div>
          ) : (
            <>
              {pending.map(renderRow)}
              {completed.map(renderRow)}
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Reminder toasts */}
      <AnimatePresence>
        {toasts.length > 0 && (
          <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex flex-col gap-2">
            {toasts.map((toast) => (
              <motion.div
                key={toast.id}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8 }}
                className="pointer-events-auto flex items-center gap-2 rounded-xl border border-red-500/30 bg-background/95 px-4 py-3 shadow-lg backdrop-blur"
              >
                <Bell className="h-4 w-4 text-red-500" />
                <p className="text-sm">
                  <span className="font-semibold">{toast.title}</span>{" "}
                  — timer&apos;s up!
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </AnimatePresence>

      {/* Edit undo / error toast */}
      <AnimatePresence>
        {undoToast && (
          <motion.div
            key={undoToast.id}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8 }}
            className="pointer-events-auto fixed bottom-5 left-5 z-50 flex items-center gap-3 rounded-xl border border-border/60 bg-background/95 py-2.5 pl-4 pr-2.5 shadow-lg backdrop-blur"
          >
            {undoToast.kind === "error" ? (
              <Bell className="h-4 w-4 shrink-0 text-destructive" />
            ) : (
              <Check className="h-4 w-4 shrink-0 text-emerald-500" />
            )}
            <p className="max-w-56 truncate text-sm">{undoToast.message}</p>
            {undoToast.kind === "success" && (
              <Button
                size="sm"
                variant="outline"
                className="h-8"
                onClick={() => handleUndo(undoToast)}
              >
                Undo
              </Button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
