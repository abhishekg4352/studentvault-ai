"use client";

import {
  Brain,
  ClipboardList,
  GitBranch,
  Mic,
  ScanText,
  BarChart3,
  Calendar,
  Gamepad2,
} from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface FutureModule {
  id: string;
  title: string;
  description: string;
  icon: typeof Brain;
}

const MODULES: FutureModule[] = [
  {
    id: "quiz",
    title: "Interactive Quiz",
    description: "Auto-generated quizzes with spaced repetition.",
    icon: ClipboardList,
  },
  {
    id: "tutor",
    title: "AI Tutor",
    description: "Conversational tutor grounded in your document.",
    icon: Brain,
  },
  {
    id: "mind_map",
    title: "Mind Maps",
    description: "Visual concept maps from key concepts.",
    icon: GitBranch,
  },
  {
    id: "voice",
    title: "Voice Learning",
    description: "Listen to summaries and flashcards.",
    icon: Mic,
  },
  {
    id: "ocr",
    title: "OCR",
    description: "Extract text from scanned PDFs and images.",
    icon: ScanText,
  },
  {
    id: "analytics",
    title: "Analytics",
    description: "Track study habits and retention curves.",
    icon: BarChart3,
  },
  {
    id: "planner",
    title: "Study Planner",
    description: "Personalized study schedule across subjects.",
    icon: Calendar,
  },
  {
    id: "gamification",
    title: "Achievements",
    description: "Earn streaks, badges, and mastery levels.",
    icon: Gamepad2,
  },
];

export function FutureModulesPlaceholder() {
  return (
    <Card className="border-dashed border-border/60 bg-background/40 backdrop-blur-md">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Future Modules</CardTitle>
          <Badge variant="outline" className="text-[10px]">
            Coming Soon
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Designed extension points — each module will plug into the Learning
          Engine without redesigning this dashboard.
        </p>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((m) => {
          const Icon = m.icon;
          return (
            <div
              key={m.id}
              className="group rounded-md border border-border/60 bg-background/40 p-3 transition-colors hover:bg-background/60"
              aria-label={`${m.title} (coming soon)`}
            >
              <div className="flex items-center gap-2">
                <div className="rounded-md bg-primary/10 p-1.5 text-primary">
                  <Icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium">{m.title}</span>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {m.description}
              </p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
