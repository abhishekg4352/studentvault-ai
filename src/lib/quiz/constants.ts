export const QUIZ_VERSION = 1;

export const QUIZ_FORMATS = ["mcq", "true_false", "fill_blank"] as const;
export type QuizFormat = (typeof QUIZ_FORMATS)[number];

export const QUIZ_DEFAULTS = {
  questionCount: 10,
  questionCountMin: 5,
  questionCountMax: 20,
  timerSeconds: 30,
  timerSecondsMin: 10,
  timerSecondsMax: 120,
  passingScore: 0.6,
  weakTopicThreshold: 0.6,
  weakTopicLimit: 3,
} as const;

export const DIFFICULTY_LEVELS = ["easy", "medium", "hard"] as const;
export type DifficultyLevel = (typeof DIFFICULTY_LEVELS)[number];

export const DIFFICULTY_DISTRIBUTION: Record<
  DifficultyLevel,
  { easy: number; medium: number; hard: number }
> = {
  easy: { easy: 6, medium: 3, hard: 1 },
  medium: { easy: 2, medium: 6, hard: 2 },
  hard: { easy: 1, medium: 3, hard: 6 },
};

export const QUIZ_FORMAT_DISTRIBUTION = {
  mcq: 4,
  true_false: 3,
  fill_blank: 3,
} as const;

export const TIMER_TICK_MS = 1000;
