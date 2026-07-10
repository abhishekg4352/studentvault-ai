export type LearningDifficulty = "beginner" | "intermediate" | "advanced";

export type LearningPathType =
  | "summary"
  | "key_concepts"
  | "definitions"
  | "notes"
  | "flashcards"
  | "questions"
  | "revision"
  | "quiz"
  | "exam_ready";

export interface LearningPathStep {
  order: number;
  type: LearningPathType;
  title: string;
  description: string;
  estimatedMinutes: number;
  cached: boolean;
}

export interface RevisionItem {
  item: string;
  completed: boolean;
}

export interface LearningHubResult {
  documentId: string;
  generatedAt: string;
  estimatedStudyMinutes: number;
  difficulty: LearningDifficulty;
  difficultyScore: number;
  studyReadinessScore: number;
  topicsCovered: number;
  keyConcepts: string[];
  learningObjectives: string[];
  examTopics: string[];
  importantDefinitions: { term: string; definition: string }[];
  importantFormulae: string[];
  commonMistakes: string[];
  memoryTricks: string[];
  revisionChecklist: RevisionItem[];
  learningPath: LearningPathStep[];
  cachedSections: {
    summary: boolean;
    notes: boolean;
    questions: boolean;
    flashcards: boolean;
  };
}

export interface LearningHubBuildOptions {
  regenerate?: boolean;
  cachedFallback?: Partial<{
    summary: boolean;
    notes: boolean;
    questions: boolean;
    flashcards: boolean;
  }>;
}

export interface BuildLearningHubInput {
  document: import("@/types/workspace").WorkspaceDocument;
  options: LearningHubBuildOptions;
}
