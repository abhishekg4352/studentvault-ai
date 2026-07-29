import type { DifficultyLevel, QuizFormat } from "@/lib/quiz/constants";

export interface QuizQuestionBase {
  id: string;
  type: QuizFormat;
  prompt: string;
  correct: string | string[];
  explanation: string;
  topic: string;
  difficulty: DifficultyLevel;
}

export interface QuizQuestionMCQ extends QuizQuestionBase {
  type: "mcq";
  options: string[];
  correct: string;
}

export interface QuizQuestionTrueFalse extends QuizQuestionBase {
  type: "true_false";
  correct: "true" | "false";
}

export interface QuizQuestionFillBlank extends QuizQuestionBase {
  type: "fill_blank";
  correct: string[];
}

export type QuizQuestion =
  | QuizQuestionMCQ
  | QuizQuestionTrueFalse
  | QuizQuestionFillBlank;

export interface QuizPayload {
  version: number;
  documentId: string;
  generatedAt: string;
  questions: QuizQuestion[];
  difficulty: DifficultyLevel;
  weakTopics: string[];
  sourceChars: number;
  truncated: boolean;
}

export interface QuizAnswer {
  questionId: string;
  value: string;
  timeSpentMs: number;
  timedOut: boolean;
}

export interface QuizAttempt {
  answers: QuizAnswer[];
  startedAt: string;
  completedAt: string | null;
}

export interface TopicScore {
  topic: string;
  correct: number;
  total: number;
  accuracy: number;
  difficulty: DifficultyLevel;
}

export interface WeakTopic {
  topic: string;
  accuracy: number;
  missedCount: number;
  suggestedAction: "review_notes" | "practice_more" | "read_summary";
}

export interface QuizResult {
  totalCorrect: number;
  totalQuestions: number;
  accuracy: number;
  topicScores: TopicScore[];
  weakTopics: WeakTopic[];
  durationMs: number;
}

export interface GenerateQuizOptions {
  regenerate?: boolean;
  questionCount?: number;
  weakTopicBoost?: boolean;
}

export interface QuizDifficultyPlan {
  level: DifficultyLevel;
  distribution: { easy: number; medium: number; hard: number };
}
