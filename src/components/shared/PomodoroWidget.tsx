"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  Flame,
  Pause,
  Pencil,
  Play,
  Timer,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  DEFAULT_SETTINGS,
  loadPersistedPomodoro,
  POMODORO_DAILY_GOAL,
  POMODORO_STORAGE_KEY,
  POMODORO_UPDATED_EVENT,
  readCompletedToday,
  type PomodoroSettings,
} from "@/lib/pomodoro-storage";

const MAX_SECONDS = 180 * 60;

export function PomodoroWidget() {
  const [mounted, setMounted] = useState(false);
  const [completedToday, setCompletedToday] = useState<number>(() =>
    readCompletedToday()
  );
  const [settings, setSettings] = useState<PomodoroSettings>(DEFAULT_SETTINGS);
  const [secondsLeft, setSecondsLeft] = useState<number>(
    DEFAULT_SETTINGS.focusMinutes * 60
  );
  const [isRunning, setIsRunning] = useState(false);
  const [editingTime, setEditingTime] = useState(false);
  const [draftTime, setDraftTime] = useState("");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isRunningRef = useRef(false);
  isRunningRef.current = isRunning;

  // Load persisted state and keep in sync with the full timer page
  useEffect(() => {
    setMounted(true);
    const persisted = loadPersistedPomodoro();
    if (persisted) {
      setSettings(persisted.settings);
      setCompletedToday(persisted.completedToday);
      setSecondsLeft(persisted.settings.focusMinutes * 60);
    }

    const refresh = () => {
      const p = loadPersistedPomodoro();
      if (!p) return;
      // Only update when values actually changed, so reacting to our own
      // POMODORO_UPDATED_EVENT dispatch never loops back into persistence.
      setCompletedToday((prev) =>
        prev === p.completedToday ? prev : p.completedToday
      );
      setSettings((prev) => {
        const changed = (Object.keys(prev) as (keyof PomodoroSettings)[]).some(
          (k) => prev[k] !== p.settings[k]
        );
        return changed ? p.settings : prev;
      });
      // Only re-sync the countdown when the widget timer isn't running
      if (!isRunningRef.current) {
        setSecondsLeft((prev) =>
          prev === p.settings.focusMinutes * 60
            ? prev
            : p.settings.focusMinutes * 60
        );
      }
    };

    const onStorage = (e: StorageEvent) => {
      if (e.key === POMODORO_STORAGE_KEY) refresh();
    };

    // Same-tab updates from the full timer
    window.addEventListener(POMODORO_UPDATED_EVENT, refresh);
    // Cross-tab updates
    window.addEventListener("storage", onStorage);
    // Reflect changes when the tab regains focus
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(POMODORO_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  // Countdown tick
  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      return;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  // Stop the mini timer when it hits zero (no auto-cycling in the widget)
  useEffect(() => {
    if (secondsLeft === 0) setIsRunning(false);
  }, [secondsLeft]);

  // Persist settings changes (e.g. an edited time) back to storage so the
  // full timer page and dashboard stay in sync.
  useEffect(() => {
    if (!mounted) return;
    try {
      const existing = loadPersistedPomodoro();
      window.localStorage.setItem(
        POMODORO_STORAGE_KEY,
        JSON.stringify({
          settings,
          completedToday: existing?.completedToday ?? completedToday,
          date: new Date().toDateString(),
        })
      );
      window.dispatchEvent(new CustomEvent(POMODORO_UPDATED_EVENT));
    } catch {
      // ignore
    }
  }, [settings, completedToday, mounted]);

  if (!mounted) return null;

  const goalPercent = Math.min(
    100,
    (completedToday / POMODORO_DAILY_GOAL) * 100
  );

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeLabel = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  /** Parse an MM:SS (or bare-minutes) string into seconds, clamped to 1s–180min. */
  const applyTimeEdit = () => {
    const trimmed = draftTime.trim();
    setEditingTime(false);
    if (!trimmed) return;

    const parts = trimmed.split(":");
    let totalSeconds: number | null = null;

    if (parts.length === 1) {
      const mins = Number(parts[0]);
      totalSeconds = Number.isFinite(mins) ? mins * 60 : null;
    } else if (parts.length === 2) {
      const mins = Number(parts[0]);
      const secs = Number(parts[1]);
      totalSeconds =
        Number.isFinite(mins) && Number.isFinite(secs)
          ? mins * 60 + Math.min(59, Math.max(0, Math.round(secs)))
          : null;
    }

    if (totalSeconds === null) return;
    const clamped = Math.max(1, Math.min(MAX_SECONDS, Math.round(totalSeconds)));
    setSecondsLeft(clamped);
    // Persist as the focus default for future sessions
    setSettings((prev) => ({
      ...prev,
      focusMinutes: Math.round((clamped / 60) * 100) / 100,
    }));
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-background via-background to-rose-500/5">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Timer className="h-5 w-5 text-rose-500" />
            Pomodoro Focus
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Mini countdown */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/50 bg-background/50 px-4 py-3">
            {editingTime ? (
              <div className="flex flex-col items-start gap-2">
                <Input
                  autoFocus
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyTimeEdit();
                    if (e.key === "Escape") setEditingTime(false);
                  }}
                  aria-label="Edit focus time (MM:SS)"
                  className="w-28 text-center text-lg font-bold tabular-nums"
                />
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    onClick={applyTimeEdit}
                    className="h-7 gap-1 px-2 text-xs"
                  >
                    <Check className="h-3 w-3" />
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingTime(false)}
                    className="h-7 gap-1 px-2 text-xs"
                  >
                    <X className="h-3 w-3" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftTime(timeLabel);
                  setEditingTime(true);
                }}
                className="group/time flex items-baseline gap-1.5 outline-none"
                aria-label="Edit focus time"
                title="Click to edit time"
              >
                <span className="text-4xl font-bold tabular-nums tracking-tight">
                  {timeLabel}
                </span>
                <Pencil className="h-3.5 w-3.5 text-muted-foreground opacity-0 transition-opacity group-hover/time:opacity-100" />
              </button>
            )}
            <Button
              size="sm"
              onClick={() => setIsRunning((r) => !r)}
              className="h-9 w-9 shrink-0 rounded-full p-0"
              aria-label={isRunning ? "Pause countdown" : "Start countdown"}
            >
              {isRunning ? (
                <Pause className="h-4 w-4" />
              ) : (
                <Play className="ml-0.5 h-4 w-4" />
              )}
            </Button>
          </div>

          <div className="flex items-end justify-between">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-bold tabular-nums">
                {completedToday}
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                / {POMODORO_DAILY_GOAL} today
              </span>
            </div>
            <div className="flex items-center gap-1 text-xs font-medium text-rose-600 dark:text-rose-400">
              <Flame className="h-3.5 w-3.5" />
              {Math.round(goalPercent)}%
            </div>
          </div>

          <Progress value={goalPercent} className="h-2.5" />

          <p className="text-sm text-muted-foreground">
            {goalPercent >= 100
              ? "Daily goal smashed! Time for a reward 🎉"
              : completedToday > 0
                ? `${POMODORO_DAILY_GOAL - completedToday} more pomodoro${
                    POMODORO_DAILY_GOAL - completedToday === 1 ? "" : "s"
                  } to reach your daily goal.`
                : "No focus sessions yet today — a 25-minute block is all it takes."}
          </p>

          <Button
            asChild
            variant="outline"
            className="w-full rounded-xl transition-all duration-300 hover:shadow-md"
          >
            <Link href="/tools/pomodoro">
              <ArrowUpRight className="mr-2 h-4 w-4" />
              Open full timer
            </Link>
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
