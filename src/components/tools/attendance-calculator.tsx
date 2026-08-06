"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AlertTriangle, CalendarCheck, CheckCircle2, BarChart3, BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { saveStudentMetric } from "@/lib/dashboard/actions";

export function AttendanceCalculator() {
  const [totalClasses, setTotalClasses] = useState(60);
  const [attended, setAttended] = useState(50);
  const [requiredPercent, setRequiredPercent] = useState(75);

  const stats = useMemo(() => {
    const currentPercent = totalClasses > 0 ? (attended / totalClasses) * 100 : 0;
    const missed = totalClasses - attended;
    const requiredAttended = Math.ceil((requiredPercent / 100) * totalClasses);
    const canMiss = Math.max(0, attended - requiredAttended);
    const needToAttend = Math.max(0, requiredAttended - attended);
    const isSafe = currentPercent >= requiredPercent;

    return {
      currentPercent,
      missed,
      canMiss,
      needToAttend,
      isSafe,
      requiredAttended,
    };
  }, [totalClasses, attended, requiredPercent]);

  const progressColor = stats.isSafe
    ? "bg-gradient-to-r from-emerald-500 to-emerald-400"
    : "bg-gradient-to-r from-red-500 to-red-400";

  // Persist the latest calculation so the dashboard's attendance card stays live.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveStudentMetric("attendance", {
        currentPercent: Math.round(stats.currentPercent * 10) / 10,
        requiredPercent,
        canMiss: stats.canMiss,
        needToAttend: stats.needToAttend,
        isSafe: stats.isSafe,
      });
    }, 800);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [stats, requiredPercent]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Input Section */}
        <div className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-blue-500/5 p-5 shadow-sm">
          <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-blue-500/5 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 dark:bg-blue-500/20">
                <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
              <div>
                <h3 className="font-semibold">Input Details</h3>
                <p className="text-xs text-muted-foreground">Enter your class attendance information</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="total" className="text-sm font-medium">Total classes held</Label>
                <Input
                  id="total"
                  type="number"
                  min={1}
                  value={totalClasses}
                  onChange={(e) => setTotalClasses(Number(e.target.value))}
                  className="h-10 transition-all focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="attended" className="text-sm font-medium">Classes attended</Label>
                <Input
                  id="attended"
                  type="number"
                  min={0}
                  max={totalClasses}
                  value={attended}
                  onChange={(e) => setAttended(Math.min(Number(e.target.value), totalClasses))}
                  className="h-10 transition-all focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="required" className="text-sm font-medium">Minimum required attendance (%)</Label>
                <Input
                  id="required"
                  type="number"
                  min={1}
                  max={100}
                  value={requiredPercent}
                  onChange={(e) => setRequiredPercent(Number(e.target.value))}
                  className="h-10 transition-all focus:ring-2 focus:ring-primary/20"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Results Section */}
        <div className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-emerald-500/5 p-5 shadow-sm">
          <div className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full bg-emerald-500/5 blur-2xl" />
          <div className="relative">
            <div className="flex items-center gap-2 mb-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 dark:bg-emerald-500/20">
                <CalendarCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="font-semibold">Results</h3>
              </div>
            </div>

            <div className="space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-sm font-medium">Current Attendance</span>
                  <motion.span
                    key={stats.currentPercent}
                    initial={{ scale: 1.2 }}
                    animate={{ scale: 1 }}
                    className="text-2xl font-bold tabular-nums"
                  >
                    {stats.currentPercent.toFixed(1)}%
                  </motion.span>
                </div>
                <div className="relative h-3 overflow-hidden rounded-full bg-muted">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(stats.currentPercent, 100)}%` }}
                    transition={{ duration: 0.5, ease: "easeOut" }}
                    className={`h-full rounded-full ${progressColor}`}
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Required: {requiredPercent}% ({stats.requiredAttended} classes)
                </p>
              </div>

              <motion.div
                key={stats.isSafe ? "safe" : "unsafe"}
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                className={`relative overflow-hidden rounded-xl border p-4 ${
                  stats.isSafe
                    ? "border-emerald-500/20 bg-gradient-to-br from-emerald-500/5 to-transparent"
                    : "border-red-500/20 bg-gradient-to-br from-red-500/5 to-transparent"
                }`}
              >
                <div className="flex items-center gap-2">
                  {stats.isSafe ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  )}
                  <span className="font-medium">
                    {stats.isSafe ? "You're above the requirement!" : "Below required attendance"}
                  </span>
                </div>
                <p className="mt-2 text-sm text-muted-foreground">
                  {stats.isSafe
                    ? `You can miss up to ${stats.canMiss} more class${stats.canMiss !== 1 ? "es" : ""} and still meet the ${requiredPercent}% requirement.`
                    : `You need to attend ${stats.needToAttend} more class${stats.needToAttend !== 1 ? "es" : ""} to reach ${requiredPercent}%.`}
                </p>
              </motion.div>

              <div className="grid grid-cols-2 gap-4">
                <div className="rounded-xl border border-border/40 bg-gradient-to-b from-background to-muted/20 p-4 text-center transition-colors hover:border-border/60">
                  <BarChart3 className="mx-auto h-4 w-4 text-muted-foreground" />
                  <div className="mt-2 text-2xl font-bold tabular-nums text-red-500">{stats.missed}</div>
                  <div className="text-xs text-muted-foreground">Classes missed</div>
                </div>
                <div className="rounded-xl border border-border/40 bg-gradient-to-b from-background to-muted/20 p-4 text-center transition-colors hover:border-border/60">
                  <CalendarCheck className="mx-auto h-4 w-4 text-muted-foreground" />
                  <div className="mt-2 text-2xl font-bold tabular-nums text-emerald-500">{attended}</div>
                  <div className="text-xs text-muted-foreground">Classes attended</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Reference */}
      <div className="relative overflow-hidden rounded-xl border border-border/40 bg-gradient-to-br from-background via-background to-primary/[0.02] p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-3">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Quick Reference</h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {[60, 65, 70, 75, 80, 85, 90].map((pct) => (
            <Badge
              key={pct}
              variant={requiredPercent === pct ? "default" : "secondary"}
              className={`cursor-pointer transition-all duration-200 hover:scale-105 ${
                requiredPercent === pct 
                  ? "shadow-md shadow-primary/20" 
                  : "hover:bg-accent/80"
              }`}
              onClick={() => setRequiredPercent(pct)}
            >
              {pct}% required
            </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}

