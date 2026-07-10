"use client";

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calculator, Plus, Trash2, GraduationCap, Sigma } from "lucide-react";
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
import { GRADING_SCALES, type GradingScale } from "@/lib/constants";

type Course = {
  id: string;
  name: string;
  credits: number;
  grade: number;
};

const GRADE_PRESETS: Record<GradingScale, { label: string; value: number }[]> = {
  "10": [
    { label: "O (Outstanding)", value: 10 },
    { label: "A+ (Excellent)", value: 9 },
    { label: "A (Very Good)", value: 8 },
    { label: "B+ (Good)", value: 7 },
    { label: "B (Above Avg)", value: 6 },
    { label: "C (Average)", value: 5 },
    { label: "P (Pass)", value: 4 },
    { label: "F (Fail)", value: 0 },
  ],
  "4": [
    { label: "A (4.0)", value: 4 },
    { label: "A- (3.7)", value: 3.7 },
    { label: "B+ (3.3)", value: 3.3 },
    { label: "B (3.0)", value: 3 },
    { label: "B- (2.7)", value: 2.7 },
    { label: "C+ (2.3)", value: 2.3 },
    { label: "C (2.0)", value: 2 },
    { label: "D (1.0)", value: 1 },
    { label: "F (0.0)", value: 0 },
  ],
  "100": [
    { label: "90-100 (A)", value: 95 },
    { label: "80-89 (B)", value: 85 },
    { label: "70-79 (C)", value: 75 },
    { label: "60-69 (D)", value: 65 },
    { label: "Below 60 (F)", value: 50 },
  ],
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

  function getGpaLabel(gpa: number): { label: string; color: string } {
    if (scale === "10") {
      if (gpa >= 9) return { label: "Outstanding", color: "text-emerald-600" };
      if (gpa >= 8) return { label: "Excellent", color: "text-emerald-600" };
      if (gpa >= 7) return { label: "Good", color: "text-blue-600" };
      if (gpa >= 6) return { label: "Above Average", color: "text-blue-600" };
      if (gpa >= 5) return { label: "Average", color: "text-amber-600" };
      return { label: "Needs Improvement", color: "text-red-600" };
    }
    if (scale === "4") {
      if (gpa >= 3.7) return { label: "Dean's List", color: "text-emerald-600" };
      if (gpa >= 3.0) return { label: "Good Standing", color: "text-blue-600" };
      if (gpa >= 2.0) return { label: "Satisfactory", color: "text-amber-600" };
      return { label: "Academic Probation Risk", color: "text-red-600" };
    }
    if (gpa >= 90) return { label: "Excellent", color: "text-emerald-600" };
    if (gpa >= 80) return { label: "Good", color: "text-blue-600" };
    if (gpa >= 70) return { label: "Average", color: "text-amber-600" };
    return { label: "Below Average", color: "text-red-600" };
  }

  const gpaInfo = getGpaLabel(result.gpa);
  const maxGrade = GRADING_SCALES[scale].max;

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

      {/* Formula Card */}
      <div className="rounded-xl border border-border/40 bg-gradient-to-br from-background via-background to-primary/[0.02] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Calculator className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-sm">Formula</h3>
        </div>
        <p className="font-mono text-sm text-muted-foreground">
          GPA = &Sigma;(Grade &times; Credits) / &Sigma;(Credits)
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Weighted average based on credit hours. Add all courses for your semester GPA.
        </p>
      </div>
    </div>
  );
}
