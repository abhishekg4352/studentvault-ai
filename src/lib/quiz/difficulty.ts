import {
  DIFFICULTY_DISTRIBUTION,
  type DifficultyLevel,
} from "@/lib/quiz/constants";
import type { QuizDifficultyPlan } from "@/lib/quiz/types";

interface ConfidenceEntry {
  topic: string;
  confidence: number;
}

function meanConfidence(map: ConfidenceEntry[] | undefined): number {
  if (!map || map.length === 0) return 50;
  const total = map.reduce((sum, c) => sum + c.confidence, 0);
  return total / map.length;
}

export function calculateDifficulty(
  confidenceMap: ConfidenceEntry[] | undefined,
  fallback: DifficultyLevel = "medium"
): DifficultyLevel {
  // If no confidence map provided, return the caller-provided fallback.
  if (!confidenceMap) return fallback;
  const avg = meanConfidence(confidenceMap);
  if (avg < 40) return "easy";
  if (avg < 70) return "medium";
  return "hard";
}

export function planDifficulty(
  level: DifficultyLevel,
  totalQuestions: number
): QuizDifficultyPlan {
  const base = DIFFICULTY_DISTRIBUTION[level];
  const factor = totalQuestions / 10;

  return {
    level,
    distribution: {
      easy: Math.max(0, Math.round(base.easy * factor)),
      medium: Math.max(0, Math.round(base.medium * factor)),
      hard: Math.max(0, Math.round(base.hard * factor)),
    },
  };
}

export function adjustForWeakTopics(
  plan: QuizDifficultyPlan,
  weakTopics: string[]
): QuizDifficultyPlan {
  if (weakTopics.length === 0) return plan;
  const softened: QuizDifficultyPlan = {
    level: plan.level,
    distribution: {
      easy: plan.distribution.easy + 1,
      medium: plan.distribution.medium,
      hard: Math.max(0, plan.distribution.hard - 1),
    },
  };
  return softened;
}
