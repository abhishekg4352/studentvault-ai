"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Flame, Zap, Trophy, CalendarDays } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface StreakData {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  lastActiveDate: string;
  weeklyActivity: boolean[]; // last 7 days
}

const STORAGE_KEY = "studentvault-streak";

function getInitialStreak(): StreakData {
  if (typeof window === "undefined") {
    return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0, lastActiveDate: "", weeklyActivity: [] };
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return { currentStreak: 0, longestStreak: 0, totalActiveDays: 0, lastActiveDate: "", weeklyActivity: [] };
}

function updateStreak(prev: StreakData): StreakData {
  const today = new Date().toISOString().split("T")[0];
  if (prev.lastActiveDate === today) return prev; // Already logged today

  const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
  const isConsecutive = prev.lastActiveDate === yesterday;
  const newStreak = isConsecutive ? prev.currentStreak + 1 : prev.lastActiveDate ? 1 : 1;

  // Update weekly activity (last 7 days)
  const weekly = [...prev.weeklyActivity];
  const dayOfWeek = new Date().getDay(); // 0=Sun, 6=Sat
  // Ensure array has 7 elements
  while (weekly.length < 7) weekly.push(false);
  if (weekly.length > 7) weekly.splice(0, weekly.length - 7);
  weekly[dayOfWeek] = true;

  return {
    currentStreak: newStreak,
    longestStreak: Math.max(newStreak, prev.longestStreak),
    totalActiveDays: prev.totalActiveDays + 1,
    lastActiveDate: today,
    weeklyActivity: weekly,
  };
}

function getMotivationalMessage(streak: number): string {
  if (streak === 0) return "Start your study streak today!";
  if (streak === 1) return "Great start! Come back tomorrow to keep it going.";
  if (streak < 3) return "You're building a habit! Keep it up.";
  if (streak < 5) return "Nice streak! You're on fire! 🔥";
  if (streak < 7) return "Almost a full week! Amazing dedication!";
  if (streak < 14) return "One week strong! You're unstoppable!";
  if (streak < 30) return "Two weeks of consistency! Incredible!";
  return "Legendary streak! You're a study machine! 🏆";
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function StudyStreaks() {
  const [streakData, setStreakData] = useState<StreakData>(getInitialStreak);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const current = getInitialStreak();
    const updated = updateStreak(current);
    setStreakData(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {}
  }, []);

  if (!mounted) return null;

  const message = getMotivationalMessage(streakData.currentStreak);
  const today = new Date().getDay();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="overflow-hidden border-primary/10 bg-gradient-to-br from-background via-background to-primary/5">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Flame className="h-5 w-5 text-orange-500" />
            Study Streak
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <motion.div
              key={streakData.currentStreak}
              initial={{ scale: 1.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 15 }}
              className="flex items-baseline gap-1"
            >
              <span className="text-4xl font-bold tabular-nums">
                {streakData.currentStreak}
              </span>
              <span className="text-sm font-medium text-muted-foreground">
                day{streakData.currentStreak !== 1 ? "s" : ""}
              </span>
            </motion.div>
            <div className="ml-auto flex gap-3 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <Trophy className="h-3.5 w-3.5 text-yellow-500" />
                <span>Best: {streakData.longestStreak}</span>
              </div>
              <div className="flex items-center gap-1">
                <Zap className="h-3.5 w-3.5 text-blue-500" />
                <span>{streakData.totalActiveDays} total</span>
              </div>
            </div>
          </div>

          <motion.p
            key={streakData.currentStreak}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-sm text-muted-foreground"
          >
            {message}
          </motion.p>

          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <CalendarDays className="h-3.5 w-3.5" />
              <span>This week</span>
            </div>
            <div className="flex gap-1.5">
              {DAY_LABELS.map((label, i) => (
                <div key={i} className="flex flex-1 flex-col items-center gap-1">
                  <motion.div
                    initial={false}
                    animate={{
                      scale: streakData.weeklyActivity[i] ? [1, 1.2, 1] : 1,
                      backgroundColor: streakData.weeklyActivity[i]
                        ? i === today
                          ? "rgb(249, 115, 22)"
                          : "rgb(59, 130, 246)"
                        : "rgb(229, 231, 235)",
                    }}
                    transition={{ duration: 0.3 }}
                    className={`h-8 w-full rounded-md ${
                      streakData.weeklyActivity[i]
                        ? i === today
                          ? "bg-orange-500"
                          : "bg-blue-500"
                        : "bg-gray-200 dark:bg-gray-700"
                    }`}
                  />
                  <span className="text-[10px] text-muted-foreground">
                    {label.slice(0, 2)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
