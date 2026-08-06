"use client";

import { motion } from "framer-motion";
import { Brain } from "lucide-react";
import { WidgetCard } from "@/components/dashboard/widget-card";
import { cn } from "@/lib/utils";

interface LearningScoreProps {
  score: number;
  label: string;
  caption: string;
  index?: number;
}

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

function scoreColor(score: number): string {
  if (score >= 85) return "stroke-emerald-500";
  if (score >= 70) return "stroke-teal-500";
  if (score >= 50) return "stroke-sky-500";
  if (score >= 30) return "stroke-amber-500";
  return "stroke-rose-500";
}

export function LearningScore({ score, label, caption, index = 0 }: LearningScoreProps) {
  const dashOffset = CIRCUMFERENCE * (1 - Math.min(100, score) / 100);

  return (
    <WidgetCard
      title="Learning Score"
      subtitle="AI-read of your progress"
      icon="Brain"
      accent="from-fuchsia-500 to-purple-600"
      index={index}
      actionLabel="How it works"
      actionHref="/profile"
    >
      <div className="flex flex-col items-center gap-4 py-1">
        <div className="relative">
          <svg className="h-32 w-32 -rotate-90" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              className="stroke-muted"
            />
            <motion.circle
              cx="64"
              cy="64"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              className={cn("transition-all duration-700", scoreColor(score))}
              strokeDasharray={CIRCUMFERENCE}
              initial={{ strokeDashoffset: CIRCUMFERENCE }}
              animate={{ strokeDashoffset: dashOffset }}
              transition={{ duration: 1, ease: "easeOut" }}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <motion.p
              key={score}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-3xl font-bold tabular-nums tracking-tight"
            >
              {score}
            </motion.p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
              / 100
            </p>
          </div>
        </div>
        <div className="text-center">
          <p className="flex items-center justify-center gap-1.5 text-sm font-semibold">
            <Brain className="h-4 w-4 text-fuchsia-500" />
            {label}
          </p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{caption}</p>
        </div>
      </div>
    </WidgetCard>
  );
}
