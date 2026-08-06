"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2, GraduationCap, Sigma } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GRADING_SCALES, GRADE_PRESETS, getGpaLabel, type GradingScale } from "@/lib/constants";
import { saveStudentMetric } from "@/lib/dashboard/actions";

type Course = {
  id: string;
  name: string;
  credits: number;
  grade: number;
};

function generateId() {
  return Math.random().toString(36).slice(2, 9);
}

export function GpaCalculator() {
  const [scale, setScale] = useState<GradingScale>("10");
  const [courses, setCourses] = useState<Course[]>([
    { id: generateId(), name: "Course 1", credits: 3, grade: 8 },
    { id: generateId(), name: "Course 2", credits: 4, grade: 7 },
  ]);

  const result = useMemo(() => {
    const totalCredits = courses.reduce((sum, c) => sum + c.credits, 0);
    if (totalCredits === 0) return { gpa: 0, totalCredits: 0 };

    const weightedSum = courses.reduce((sum, c) => sum + c.grade * c.credits, 0);
    const gpa = weightedSum / totalCredits;

    return { gpa, totalCredits };
  }, [courses]);

  function addCourse() {
    setCourses((prev) => [
      ...prev,
      { id: generateId(), name: `Course ${prev.length + 1}`, credits: 3, grade: GRADE_PRESETS[scale][2]?.value ?? 7 },
    ]);
  }

  function removeCourse(id: string) {
    setCourses((prev) => prev.filter((c) => c.id !== id));
  }

  function updateCourse(id: string, field: keyof Course, value: string | number) {
    setCourses((prev) =>
      prev.map((c) => (c.id === id ? { ...c, [field]: value } : c))
    );
  }

  const gpaInfo = getGpaLabel(result.gpa, scale);
  const maxGrade = GRADING_SCALES[scale].max;

  // Persist the latest calculation so the dashboard's CGPA card stays live.
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (result.totalCredits === 0) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      void saveStudentMetric("gpa", {
        gpa: Math.round(result.gpa * 100) / 100,
        label: gpaInfo.label,
        scale,
        credits: result.totalCredits,
      });
    }, 800);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [result.gpa, result.totalCredits, scale, gpaInfo.label]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Grading Scale Selector */}
      <div className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-primary/5 p-5 shadow-sm">
        <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-primary/5 blur-2xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Sigma className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold">Grading Scale</h3>
              <p className="text-sm text-muted-foreground">Select your institution&apos;s grading system</p>
            </div>
          </div>
          <Select value={scale} onValueChange={(v) => setScale(v as GradingScale)}>
            <SelectTrigger className="w-full sm:w-48 rounded-xl border-border/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(GRADING_SCALES).map(([key, val]) => (
                <SelectItem key={key} value={key}>
                  {val.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* GPA Display */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-primary/[0.05] via-background to-background p-8 text-center shadow-sm"
      >
        <div className="pointer-events-none absolute -left-12 -top-12 h-48 w-48 rounded-full bg-primary/5 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-8 -right-8 h-24 w-24 rounded-full bg-ring/5 blur-2xl" />
        <div className="relative">
          <GraduationCap className="mx-auto h-8 w-8 text-primary" />
          <AnimatePresence mode="wait">
            <motion.div
              key={result.gpa}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ type: "spring", stiffness: 200, damping: 15 }}
            >
              <div className="mt-4 text-5xl font-bold tabular-nums">
                {result.gpa.toFixed(2)}
              </div>
              <div className="mt-2 text-sm text-muted-foreground">
                out of {maxGrade} &middot; {result.totalCredits} total credits
              </div>
              <Badge variant="secondary" className={`mt-3 ${gpaInfo.color} border-0 bg-gradient-to-r from-transparent via-current/5 to-transparent`}>
                {gpaInfo.label}
              </Badge>
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      {/* Courses */}
      <div className="relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-br from-background via-background to-background shadow-sm">
        <div className="flex flex-row items-center justify-between border-b border-border/50 px-5 py-4">
          <div>
            <h3 className="font-semibold">Courses</h3>
            <p className="text-sm text-muted-foreground">Add your courses with credits and grades</p>
          </div>
          <Button onClick={addCourse} size="sm" className="rounded-xl shadow-sm">
            <Plus className="mr-1.5 h-4 w-4" />
            Add Course
          </Button>
        </div>
        <div className="space-y-3 p-5">
          <AnimatePresence>
            {courses.map((course) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden rounded-lg border border-border/40 bg-gradient-to-r from-background to-muted/30 p-4 transition-colors hover:border-border/60"
              >
                <div className="grid gap-3 sm:grid-cols-[1fr_100px_140px_40px]">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Course Name</Label>
                    <Input
                      value={course.name}
                      onChange={(e) => updateCourse(course.id, "name", e.target.value)}
                      className="h-9 transition-all focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Credits</Label>
                    <Input
                      type="number"
                      min={1}
                      max={10}
                      value={course.credits}
                      onChange={(e) => updateCourse(course.id, "credits", Number(e.target.value))}
                      className="h-9 transition-all focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">Grade</Label>
                    <Select
                      value={String(course.grade)}
                      onValueChange={(v) => updateCourse(course.id, "grade", Number(v))}
                    >
                      <SelectTrigger className="h-9 rounded-lg border-border/50">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {GRADE_PRESETS[scale].map((g) => (
                          <SelectItem key={g.value} value={String(g.value)}>
                            {g.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-end">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => removeCourse(course.id)}
                      disabled={courses.length <= 1}
                      className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

    </div>
  );
}
