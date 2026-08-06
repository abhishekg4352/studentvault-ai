"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Brain,
  Check,
  Coffee,
  Flame,
  Minus,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Settings2,
  SkipForward,
  Timer,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  DEFAULT_SETTINGS,
  loadPersistedPomodoro,
  notifyPomodoroUpdated,
  POMODORO_DAILY_GOAL,
  POMODORO_STORAGE_KEY,
  type PersistedPomodoroState,
  type PomodoroSettings,
} from "@/lib/pomodoro-storage";
import { playCompletionSound } from "@/lib/sound";
import { recordStudySession } from "@/lib/dashboard/actions";
import { cn } from "@/lib/utils";

type TimerMode = "focus" | "shortBreak" | "longBreak";

const MODE_META: Record<
  TimerMode,
  { label: string; icon: typeof Timer; accent: string; ring: string }
> = {
  focus: {
    label: "Focus",
    icon: Brain,
    accent: "text-rose-600 dark:text-rose-400",
    ring: "stroke-rose-500",
  },
  shortBreak: {
    label: "Short Break",
    icon: Coffee,
    accent: "text-emerald-600 dark:text-emerald-400",
    ring: "stroke-emerald-500",
  },
  longBreak: {
    label: "Long Break",
    icon: Coffee,
    accent: "text-sky-600 dark:text-sky-400",
    ring: "stroke-sky-500",
  },
};

function notify(title: string, body: string) {
  try {
    if (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      new Notification(title, { body });
    }
  } catch {
    // ignore
  }
}

export function PomodoroTimer() {
  const [persisted] = useState<PersistedPomodoroState | null>(() =>
    loadPersistedPomodoro()
  );

  const [settings, setSettings] = useState<PomodoroSettings>(
    () => persisted?.settings ?? DEFAULT_SETTINGS
  );
  const [mode, setMode] = useState<TimerMode>("focus");
  const [secondsLeft, setSecondsLeft] = useState<number>(
    () => (persisted?.settings ?? DEFAULT_SETTINGS).focusMinutes * 60
  );
  const [isRunning, setIsRunning] = useState(false);
  const [completedToday, setCompletedToday] = useState<number>(
    () => persisted?.completedToday ?? 0
  );
  const [showSettings, setShowSettings] = useState(false);
  const [editingTime, setEditingTime] = useState(false);
  const [draftTime, setDraftTime] = useState("");

  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const modeRef = useRef<TimerMode>(mode);
  modeRef.current = mode;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const cycleCountRef = useRef(0);

  const totalSeconds = useMemo(() => {
    switch (mode) {
      case "focus":
        return settings.focusMinutes * 60;
      case "shortBreak":
        return settings.shortBreakMinutes * 60;
      case "longBreak":
        return settings.longBreakMinutes * 60;
    }
  }, [mode, settings]);

  // Persist settings + daily count, and notify the dashboard widget
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(
        POMODORO_STORAGE_KEY,
        JSON.stringify({
          settings,
          completedToday,
          date: new Date().toDateString(),
        } satisfies PersistedPomodoroState)
      );
      notifyPomodoroUpdated();
    } catch {
      // ignore
    }
  }, [settings, completedToday]);

  // Keep the document title in sync
  useEffect(() => {
    const fmt = `${Math.floor(secondsLeft / 60)}:${String(
      secondsLeft % 60
    ).padStart(2, "0")}`;
    document.title = isRunning
      ? `${fmt} · ${MODE_META[mode].label}`
      : "Pomodoro Timer";
    return () => {
      document.title = "StudentVault AI";
    };
  }, [secondsLeft, isRunning, mode]);

  const finishMode = useCallback(() => {
    const wasFocus = modeRef.current === "focus";

    setEditingTime(false);

    if (wasFocus) {
      cycleCountRef.current += 1;
      const count = cycleCountRef.current;
      setCompletedToday((c) => c + 1);

      // Record the completed focus session so the dashboard can show real
      // study hours and streak data.
      void recordStudySession({
        minutes: settingsRef.current.focusMinutes,
        source: "pomodoro",
      });

      const longBreakDue =
        count % settingsRef.current.longBreakInterval === 0;
      const nextMode: TimerMode = longBreakDue
        ? "longBreak"
        : "shortBreak";

      setMode(nextMode);
      setSecondsLeft(
        (nextMode === "longBreak"
          ? settingsRef.current.longBreakMinutes
          : settingsRef.current.shortBreakMinutes) * 60
      );
      setIsRunning(settingsRef.current.autoStartBreaks);
      notify(
        "Focus session complete! 🎉",
        "Time for a well-earned break."
      );
    } else {
      setMode("focus");
      setSecondsLeft(settingsRef.current.focusMinutes * 60);
      setIsRunning(settingsRef.current.autoStartFocus);
      notify("Break over — time to focus", "Let's get back to studying.");
    }

    if (settingsRef.current.soundOn) {
      playCompletionSound();
    }
  }, []);

  // Clamp secondsLeft when durations change mid-session (settings edits)
  useEffect(() => {
    setSecondsLeft((s) => Math.min(s, totalSeconds));
  }, [totalSeconds]);

  // Detect timer reaching zero (outside the updater — keeps updaters pure)
  useEffect(() => {
    if (secondsLeft === 0 && isRunning) {
      finishMode();
    }
  }, [secondsLeft, isRunning, finishMode]);

  // Interval tick
  useEffect(() => {
    if (!isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
      return;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => (s <= 0 ? 0 : s - 1));
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  // Request notification permission once
  useEffect(() => {
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      void Notification.requestPermission().catch(() => {});
    }
  }, []);

  const start = useCallback(() => {
    if (secondsLeft === 0) {
      setSecondsLeft(
        mode === "focus"
          ? settings.focusMinutes * 60
          : mode === "shortBreak"
            ? settings.shortBreakMinutes * 60
            : settings.longBreakMinutes * 60
      );
    }
    setIsRunning(true);
  }, [secondsLeft, mode, settings]);

  const pause = useCallback(() => setIsRunning(false), []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setEditingTime(false);
    setSecondsLeft(
      mode === "focus"
        ? settings.focusMinutes * 60
        : mode === "shortBreak"
          ? settings.shortBreakMinutes * 60
          : settings.longBreakMinutes * 60
    );
  }, [mode, settings]);

  const skip = useCallback(() => {
    setIsRunning(false);
    finishMode();
  }, [finishMode]);

  const switchMode = useCallback(
    (next: TimerMode) => {
      setIsRunning(false);
      setEditingTime(false);
      setMode(next);
      setSecondsLeft(
        next === "focus"
          ? settings.focusMinutes * 60
          : next === "shortBreak"
            ? settings.shortBreakMinutes * 60
            : settings.longBreakMinutes * 60
      );
    },
    [settings]
  );

  // Spacebar shortcut (excludes inputs and buttons so focused controls don't double-fire)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space") return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("input, button, textarea, select, a")) return;
      e.preventDefault();
      if (isRunning) pause();
      else start();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isRunning, start, pause]);

  const progress =
    totalSeconds > 0
      ? Math.max(0, Math.min(100, ((totalSeconds - secondsLeft) / totalSeconds) * 100))
      : 0;

  const RADIUS = 120;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
  const dashOffset = CIRCUMFERENCE * (1 - progress / 100);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;
  const timeLabel = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;

  const dailyGoal = POMODORO_DAILY_GOAL;
  const goalPercent = Math.min(100, (completedToday / dailyGoal) * 100);

  const ModeIcon = MODE_META[mode].icon;

  const updateSetting = (
    key: keyof PomodoroSettings,
    value: number | boolean
  ) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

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
    const clampedSeconds = Math.max(
      1,
      Math.min(180 * 60, Math.round(totalSeconds))
    );
    setSecondsLeft(clampedSeconds);

    // Persist the edited duration as this mode's default for future sessions
    const minutes = Math.round((clampedSeconds / 60) * 100) / 100;
    if (mode === "focus") updateSetting("focusMinutes", minutes);
    else if (mode === "shortBreak") updateSetting("shortBreakMinutes", minutes);
    else updateSetting("longBreakMinutes", minutes);
  };

  /** Nudge the current session time by a delta (seconds), clamped to 1s–180min. */
  const nudgeTime = (deltaSeconds: number) => {
    setEditingTime(false);
    setSecondsLeft((s) => Math.max(1, Math.min(180 * 60, s + deltaSeconds)));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Timer Card */}
      <div className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-rose-500/5 p-6 shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-rose-500/5 blur-3xl" />

        {/* Mode tabs */}
        <div className="relative mb-6 flex items-center justify-center gap-2">
          {(Object.keys(MODE_META) as TimerMode[]).map((m) => {
            const active = mode === m;
            const Icon = MODE_META[m].icon;
            return (
              <button
                key={m}
                onClick={() => switchMode(m)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all",
                  active
                    ? cn("bg-background shadow-sm", MODE_META[m].accent)
                    : "border-border/60 text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {MODE_META[m].label}
              </button>
            );
          })}
        </div>

        {/* Ring */}
        <div className="relative mx-auto flex h-64 w-64 items-center justify-center">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 280 280">
            <circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              className="stroke-border/50"
            />
            <motion.circle
              cx="140"
              cy="140"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              className={cn("transition-all duration-500", MODE_META[mode].ring)}
              strokeDasharray={CIRCUMFERENCE}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 0.5, ease: "easeInOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {editingTime ? (
              <div className="flex flex-col items-center gap-3">
                <Input
                  autoFocus
                  value={draftTime}
                  onChange={(e) => setDraftTime(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") applyTimeEdit();
                    if (e.key === "Escape") setEditingTime(false);
                  }}
                  aria-label="Edit timer time (MM:SS)"
                  className="w-36 text-center text-2xl font-bold tabular-nums tracking-tight"
                />
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={applyTimeEdit}
                    className="h-8 gap-1 px-3 text-xs"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Save
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingTime(false)}
                    className="h-8 gap-1 px-3 text-xs"
                  >
                    <X className="h-3.5 w-3.5" />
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
                className="group/time flex flex-col items-center outline-none transition-opacity hover:opacity-90"
                aria-label="Edit timer time"
                title="Click to edit time"
              >
                <motion.p
                  key={timeLabel}
                  initial={{ opacity: 0.4, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-5xl font-bold tabular-nums tracking-tight sm:text-6xl"
                >
                  {timeLabel}
                </motion.p>
                <span className="mt-1 flex items-center gap-1 text-[11px] font-medium text-muted-foreground/80 opacity-0 transition-opacity group-hover/time:opacity-100">
                  <Pencil className="h-3 w-3" />
                  Click to edit
                </span>
              </button>
            )}
            <p
              className={cn(
                "mt-1 flex items-center gap-1 text-sm font-medium",
                MODE_META[mode].accent
              )}
            >
              <ModeIcon className="h-4 w-4" />
              {MODE_META[mode].label}
            </p>
          </div>
        </div>

        {/* Quick adjust */}
        <div className="relative mt-5 flex items-center justify-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => nudgeTime(-5 * 60)}
            aria-label="Subtract 5 minutes"
            className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
          >
            <Minus className="h-3 w-3" />
            5 min
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => nudgeTime(-60)}
            aria-label="Subtract 1 minute"
            className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
          >
            <Minus className="h-3 w-3" />
            1 min
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => nudgeTime(60)}
            aria-label="Add 1 minute"
            className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
          >
            <Plus className="h-3 w-3" />
            1 min
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => nudgeTime(5 * 60)}
            aria-label="Add 5 minutes"
            className="h-7 gap-1 rounded-full px-2.5 text-xs text-muted-foreground"
          >
            <Plus className="h-3 w-3" />
            5 min
          </Button>
        </div>

        {/* Controls */}
        <div className="relative mt-6 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="icon"
            onClick={reset}
            aria-label="Reset timer"
            className="h-12 w-12 rounded-full"
          >
            <RotateCcw className="h-5 w-5" />
          </Button>
          <Button
            onClick={isRunning ? pause : start}
            size="lg"
            className="h-14 w-14 rounded-full shadow-lg shadow-primary/20 transition-all hover:scale-105"
            aria-label={isRunning ? "Pause timer" : "Start timer"}
          >
            {isRunning ? (
              <Pause className="h-6 w-6" />
            ) : (
              <Play className="ml-0.5 h-6 w-6" />
            )}
          </Button>
          <Button
            variant="outline"
            size="icon"
            onClick={skip}
            aria-label="Skip to next"
            className="h-12 w-12 rounded-full"
          >
            <SkipForward className="h-5 w-5" />
          </Button>
        </div>

        <p className="relative mt-4 text-center text-xs text-muted-foreground">
          Press{" "}
          <kbd className="rounded border border-border/60 bg-muted px-1.5 py-0.5 font-mono">
            Space
          </kbd>{" "}
          to{isRunning ? " pause" : " start"}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Today's progress */}
        <Card className="border-border/50 bg-background/40 backdrop-blur-md">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Flame className="h-4 w-4 text-orange-500" />
              Today&apos;s Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-end justify-between">
              <p className="text-3xl font-bold tabular-nums">
                {completedToday}
                <span className="text-sm font-normal text-muted-foreground">
                  {" "}
                  / {dailyGoal} pomodoros
                </span>
              </p>
              <Badge
                variant="secondary"
                className="bg-orange-500/10 text-orange-600 dark:text-orange-400"
              >
                {Math.round(goalPercent)}%
              </Badge>
            </div>
            <Progress value={goalPercent} className="h-2.5" />
            <p className="text-xs text-muted-foreground">
              {goalPercent >= 100
                ? "Daily goal smashed! 🎉"
                : completedToday > 0
                  ? `${dailyGoal - completedToday} more to reach your daily goal.`
                  : "Complete your first focus session to start the streak."}
            </p>
          </CardContent>
        </Card>

        {/* Settings */}
        <Card className="border-border/50 bg-background/40 backdrop-blur-md">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between text-base">
              <span className="flex items-center gap-2">
                <Settings2 className="h-4 w-4 text-muted-foreground" />
                Settings
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSettings((v) => !v)}
                className="text-xs text-muted-foreground"
              >
                {showSettings ? "Hide" : "Customize"}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <AnimatePresence initial={false}>
              {showSettings ? (
                <motion.div
                  key="settings"
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-3">
                      {(
                        [
                          ["focusMinutes", "Focus"],
                          ["shortBreakMinutes", "Short break"],
                          ["longBreakMinutes", "Long break"],
                        ] as const
                      ).map(([key, label]) => (
                        <div key={key} className="space-y-1.5">
                          <Label
                            htmlFor={key}
                            className="text-xs text-muted-foreground"
                          >
                            {label} (min)
                          </Label>
                          <Input
                            id={key}
                            type="number"
                            min={1}
                            max={180}
                            value={settings[key]}
                            onChange={(e) =>
                              updateSetting(
                                key,
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                            className="text-center"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="space-y-1.5">
                      <Label
                        htmlFor="interval"
                        className="text-xs text-muted-foreground"
                      >
                        Long break after (pomodoros)
                      </Label>
                      <Input
                        id="interval"
                        type="number"
                        min={1}
                        max={12}
                        value={settings.longBreakInterval}
                        onChange={(e) =>
                          updateSetting(
                            "longBreakInterval",
                            Math.max(1, Number(e.target.value) || 1)
                          )
                        }
                        className="max-w-24"
                      />
                    </div>
                    <div className="space-y-2 pt-1">
                      {(
                        [
                          ["autoStartBreaks", "Auto-start breaks"],
                          ["autoStartFocus", "Auto-start focus"],
                        ] as const
                      ).map(([key, label]) => (
                        <label
                          key={key}
                          className="flex cursor-pointer items-center gap-2 text-sm"
                        >
                          <input
                            type="checkbox"
                            checked={settings[key]}
                            onChange={(e) =>
                              updateSetting(key, e.target.checked)
                            }
                            className="h-4 w-4 rounded border-border accent-primary"
                          />
                          {label}
                        </label>
                      ))}
                      <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <input
                          type="checkbox"
                          checked={settings.soundOn}
                          onChange={(e) =>
                            updateSetting("soundOn", e.target.checked)
                          }
                          className="h-4 w-4 rounded border-border accent-primary"
                        />
                        {settings.soundOn ? (
                          <Volume2 className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <VolumeX className="h-4 w-4 text-muted-foreground" />
                        )}
                        Completion sound
                      </label>
                    </div>
                  </div>
                </motion.div>
              ) : (
                <motion.p
                  key="hint"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-sm text-muted-foreground"
                >
                  Customize session lengths, auto-start behaviour, and
                  notifications. Settings are saved in your browser.
                </motion.p>
              )}
            </AnimatePresence>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
