export const TUTOR_VERSION = 1;

export const TUTOR_MODE_IDS = {
  EXPLAIN: "explain",
  SOCRATIC: "socratic",
  PRACTICE: "practice",
  DOUBT: "doubt",
  VIVA_LITE: "viva_lite",
} as const;

export type TutorModeId =
  (typeof TUTOR_MODE_IDS)[keyof typeof TUTOR_MODE_IDS];

export const ACTIVE_TUTOR_MODES: TutorModeId[] = [
  TUTOR_MODE_IDS.EXPLAIN,
  TUTOR_MODE_IDS.SOCRATIC,
  TUTOR_MODE_IDS.PRACTICE,
  TUTOR_MODE_IDS.DOUBT,
];

export const MODE_LABELS: Record<TutorModeId, string> = {
  explain: "Explain",
  socratic: "Socratic",
  practice: "Practice",
  doubt: "Doubt",
  viva_lite: "Viva (Coming Soon)",
};

export const STARTER_PROMPTS: { label: string; mode: TutorModeId }[] = [
  { label: "Explain this chapter", mode: TUTOR_MODE_IDS.EXPLAIN },
  { label: "Quiz me", mode: TUTOR_MODE_IDS.PRACTICE },
  { label: "Teach me slowly", mode: TUTOR_MODE_IDS.SOCRATIC },
];

export const PERSONALIZATION_BUDGET = {
  maxContextChars: 10000,
  maxMessages: 10,
  maxKeyConcepts: 6,
  maxDefinitions: 5,
  maxWeakTopics: 3,
} as const;

export const CONFIDENCE_LEVELS = ["grounded", "extended", "uncertain"] as const;
export type ConfidenceLevel = (typeof CONFIDENCE_LEVELS)[number];

export const CONFIDENCE_META: Record<
  ConfidenceLevel,
  { label: string; emoji: string; className: string }
> = {
  grounded: {
    label: "Grounded",
    emoji: "🟢",
    className:
      "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  },
  extended: {
    label: "Extended",
    emoji: "🟡",
    className:
      "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400",
  },
  uncertain: {
    label: "Uncertain",
    emoji: "🔴",
    className:
      "border-rose-500/40 bg-rose-500/10 text-rose-700 dark:text-rose-400",
  },
};

export const CONFIDENCE_THRESHOLDS = {
  groundedMinRatio: 0.5,
  extendedMinRatio: 0.2,
  minDocTermsForFullScoring: 4,
  longResponseChars: 400,
} as const;

export const TUTOR_LIMITS = {
  titleMin: 1,
  titleMax: 200,
  messageMax: 4000,
  messagesJsonbMaxBytes: 1_000_000,
  misconceptionsJsonbMaxBytes: 100_000,
} as const;

export const MAX_TITLE_LENGTH = TUTOR_LIMITS.titleMax;
export const MAX_MESSAGE_CONTENT = TUTOR_LIMITS.messageMax;
