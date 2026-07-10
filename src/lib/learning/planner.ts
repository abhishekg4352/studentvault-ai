import "server-only";

import type {
  LearningDifficulty,
  LearningHubResult,
  LearningPathStep,
  RevisionItem,
} from "@/lib/learning/types";

export interface RawLearningHubModel {
  summary: string;
  notes: { title: string; bullets: string[] }[];
  flashcards: { front: string; back: string }[];
  questions: { question: string; answer: string }[];
  keyConcepts: string[];
  learningObjectives: string[];
  examTopics: string[];
  importantDefinitions: { term: string; definition: string }[];
  importantFormulae: string[];
  commonMistakes: string[];
  memoryTricks: string[];
  revisionItems: string[];
  difficulty: LearningDifficulty;
  difficultyScore: number;
  estimatedStudyMinutes: number;
  topicsCovered: number;
  learningPath: {
    type: string;
    title: string;
    description: string;
    estimatedMinutes: number;
  }[];
  studyReadinessScore: number;
}

export interface ComposeLearningHubInput {
  documentId: string;
  generatedAt: string;
  parsed: RawLearningHubModel;
  revisionChecklist: RevisionItem[];
  learningPath: LearningPathStep[];
  cachedSections: {
    summary: boolean;
    notes: boolean;
    questions: boolean;
    flashcards: boolean;
  };
}

const DEFAULT_PATH_SEQUENCE: {
  type: LearningPathStep["type"];
  title: string;
  description: string;
  estimatedMinutes: number;
}[] = [
  {
    type: "summary",
    title: "Read Summary",
    description: "Skim the document overview for context.",
    estimatedMinutes: 4,
  },
  {
    type: "key_concepts",
    title: "Understand Key Concepts",
    description: "Master the 5–10 most important ideas.",
    estimatedMinutes: 6,
  },
  {
    type: "definitions",
    title: "Review Definitions",
    description: "Lock down terminology and notation.",
    estimatedMinutes: 4,
  },
  {
    type: "notes",
    title: "Study Notes",
    description: "Work through structured notes section by section.",
    estimatedMinutes: 10,
  },
  {
    type: "flashcards",
    title: "Memorize Flashcards",
    description: "Use active recall with the 10 generated flashcards.",
    estimatedMinutes: 8,
  },
  {
    type: "questions",
    title: "Answer Questions",
    description: "Attempt the 7 practice questions before checking answers.",
    estimatedMinutes: 10,
  },
  {
    type: "revision",
    title: "Revision",
    description: "Walk through the revision checklist.",
    estimatedMinutes: 5,
  },
  {
    type: "quiz",
    title: "Quiz",
    description: "Take an auto-generated quiz (coming soon).",
    estimatedMinutes: 5,
  },
  {
    type: "exam_ready",
    title: "Exam Ready",
    description: "You're prepared — review weak spots one last time.",
    estimatedMinutes: 3,
  },
];

export function buildLearningPath(params: {
  difficulty: LearningDifficulty;
  difficultyScore: number;
  sections: {
    summary: boolean;
    notes: boolean;
    questions: boolean;
    flashcards: boolean;
  };
  modelPath: RawLearningHubModel["learningPath"];
  estimatedStudyMinutes: number;
}): LearningPathStep[] {
  const { difficultyScore, sections, modelPath, estimatedStudyMinutes } = params;

  if (modelPath.length > 0) {
    return modelPath.map((step, index) => ({
      order: index + 1,
      type: (step.type as LearningPathStep["type"]) ?? "summary",
      title: step.title,
      description: step.description,
      estimatedMinutes: step.estimatedMinutes,
      cached: isCachedType(step.type, sections),
    }));
  }

  const scaling = Math.max(0.7, Math.min(1.6, difficultyScore / 60));
  const totalDefault = DEFAULT_PATH_SEQUENCE.reduce(
    (sum, step) => sum + step.estimatedMinutes,
    0
  );
  const factor = Math.max(0.6, estimatedStudyMinutes / totalDefault);

  return DEFAULT_PATH_SEQUENCE.map((step, index) => ({
    order: index + 1,
    type: step.type,
    title: step.title,
    description: step.description,
    estimatedMinutes: Math.max(
      2,
      Math.round(step.estimatedMinutes * factor * scaling * 0.6)
    ),
    cached: isCachedType(step.type, sections),
  }));
}

function isCachedType(
  type: string,
  sections: { summary: boolean; notes: boolean; questions: boolean; flashcards: boolean }
): boolean {
  if (type === "summary") return sections.summary;
  if (type === "notes") return sections.notes;
  if (type === "flashcards") return sections.flashcards;
  if (type === "questions") return sections.questions;
  return false;
}

export function buildRevisionChecklist(items: string[]): RevisionItem[] {
  return items.map((item) => ({ item, completed: false }));
}

export function composeLearningHub(
  input: ComposeLearningHubInput
): LearningHubResult {
  const { documentId, generatedAt, parsed, revisionChecklist, learningPath, cachedSections } =
    input;

  return {
    documentId,
    generatedAt,
    estimatedStudyMinutes: parsed.estimatedStudyMinutes,
    difficulty: parsed.difficulty,
    difficultyScore: parsed.difficultyScore,
    studyReadinessScore: parsed.studyReadinessScore,
    topicsCovered: parsed.topicsCovered,
    keyConcepts: parsed.keyConcepts,
    learningObjectives: parsed.learningObjectives,
    examTopics: parsed.examTopics,
    importantDefinitions: parsed.importantDefinitions,
    importantFormulae: parsed.importantFormulae,
    commonMistakes: parsed.commonMistakes,
    memoryTricks: parsed.memoryTricks,
    revisionChecklist,
    learningPath,
    cachedSections,
  };
}
