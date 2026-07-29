interface FeatureFlag {
  id: string;
  enabled: boolean;
  description: string;
}

export const FEATURES: Record<string, FeatureFlag> = {
  LEARNING_HUB: { id: "LEARNING_HUB", enabled: true, description: "..." },
  AI_TUTOR: { id: "AI_TUTOR", enabled: true, description: "..." },
  QUIZ: { id: "QUIZ", enabled: true, description: "AI-generated adaptive quizzes per document." },
  // ... other flags ...
};
export function isFeatureEnabled(id: string): boolean {
  return FEATURES[id]?.enabled === true;
}
