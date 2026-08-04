"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Flame, Play, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  POMODORO_DAILY_GOAL,
  POMODORO_STORAGE_KEY,
  POMODORO_UPDATED_EVENT,
  readCompletedToday,
} from "@/lib/pomodoro-storage";

export function PomodoroWidget() {
  const [completedToday, setCompletedToday] = useState<number>(
    () => readCompletedToday()
  );
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);

    const refresh = () => setCompletedToday(readCompletedToday());

    const onStorage = (e: StorageEvent) => {
      if (e.key === POMODORO_STORAGE_KEY) refresh();
    };

    // Same-tab updates from the timer
    window.addEventListener(POMODORO_UPDATED_EVENT, refresh);
    // Cross-tab updates (and any other writes to the same key)
    window.addEventListener("storage", onStorage);
    // Reflect the count when the tab regains focus
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener(POMODORO_UPDATED_EVENT, refresh);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  if (!mounted) return null;

  const goalPercent = Math.min(
    100,
    (completedToday / POMODORO_DAILY_GOAL) * 100
  );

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

          <Button asChild className="w-full rounded-xl shadow-md shadow-rose-500/10 transition-all duration-300 hover:shadow-lg hover:shadow-rose-500/20 hover:-translate-y-0.5">
            <Link href="/tools/pomodoro">
              <Play className="mr-2 h-4 w-4" />
              Start focus
            </Link>
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
}
