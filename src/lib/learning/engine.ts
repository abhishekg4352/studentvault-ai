import "server-only";

import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { logError } from "@/lib/logger";
import { buildDocumentContext } from "@/lib/workspace/context";
import {
  readLearningCache,
  writeLearningCache,
  type LearningCacheAction,
} from "@/lib/learning/cache";
import {
  buildLearningPath,
  buildRevisionChecklist,
  composeLearningHub,
} from "@/lib/learning/planner";
import {
  UNIFIED_PROMPT,
  buildFromUnified,
} from "@/lib/learning/prompts";
import type {
  BuildLearningHubInput,
  LearningHubResult,
} from "@/lib/learning/types";
import type { WorkspaceDocument } from "@/types/workspace";
import type { Json } from "@/lib/supabase/types";

async function runUnifiedModel(doc: WorkspaceDocument): Promise<unknown> {
  const provider = await getProvider();
  let attempt = 0;
  const maxAttempts = 2;

  while (attempt < maxAttempts) {
    try {
      const system = attempt === 0
        ? `You are the StudentVault AI learning engine. Analyze the document and produce a complete learning profile.\n\n${buildDocumentContext(doc)}`
        : `You are the StudentVault AI learning engine. Analyze the document and produce a complete learning profile.\n\n${buildDocumentContext(doc)}\n\nCRITICAL: Respond with ONLY valid JSON. No preamble, no explanation, no markdown formatting, no code fences.`;
      
      const userContent = `${UNIFIED_PROMPT}\n\nReturn ONLY the JSON object.`;

      let raw = "";
      for await (const delta of provider.chat(
        [{ role: "user", content: userContent }],
        { system, temperature: 0.3, format: "json" }
      )) {
        raw += delta;
      }
      return parseJsonObjectFromModel(raw);
    } catch (err) {
      attempt += 1;
      if (attempt >= maxAttempts) {
        throw err;
      }
    }
  }
  
  throw new Error("Failed to generate learning hub after retries");
}

export async function buildLearningHub(
  input: BuildLearningHubInput
): Promise<LearningHubResult> {
  const { document, options } = input;
  const regenerate = options.regenerate === true;

  if (!regenerate) {
    const cached = await readLearningCache(
      document.id,
      document.userId,
      "learning_hub"
    );
    if (cached) {
      return cached as unknown as LearningHubResult;
    }
  }

  const cachedFallback = options.cachedFallback ?? {};

  const cachedSections = {
    summary:
      cachedFallback.summary === true ||
      (await readLearningCache(document.id, document.userId, "summary")) !==
        null,
    notes:
      cachedFallback.notes === true ||
      (await readLearningCache(document.id, document.userId, "notes")) !==
        null,
    questions:
      cachedFallback.questions === true ||
      (await readLearningCache(document.id, document.userId, "questions")) !==
        null,
    flashcards:
      cachedFallback.flashcards === true ||
      (await readLearningCache(document.id, document.userId, "flashcards")) !==
        null,
  };

  let rawModel: unknown;
  try {
    rawModel = await Promise.race([
      runUnifiedModel(document),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("AI response timed out")), 45000)
      ),
    ]);
  } catch (err) {
    logError("Learning.Engine", err);
    const [cachedSummary, cachedNotes, cachedFlashcards, cachedQuestions] = await Promise.all([
      readLearningCache(document.id, document.userId, "summary"),
      readLearningCache(document.id, document.userId, "notes"),
      readLearningCache(document.id, document.userId, "flashcards"),
      readLearningCache(document.id, document.userId, "questions"),
    ]);

    function readSummaryField<T>(cached: unknown, field: string, fallback: T): T {
      if (cached && typeof cached === "object" && field in cached) {
        return (cached as Record<string, unknown>)[field] as T;
      }
      return fallback;
    }

    rawModel = {
      summary: readSummaryField<string>(cachedSummary, "summary", "Summary could not be generated. Please try again."),
      notes: cachedNotes ?? { sections: [] },
      flashcards: cachedFlashcards ?? { cards: [] },
      questions: cachedQuestions ?? { questions: [] },
      keyConcepts: readSummaryField<string[]>(cachedSummary, "keyConcepts", []),
      learningObjectives: [],
      examTopics: readSummaryField<string[]>(cachedSummary, "examTopics", []),
      importantDefinitions: [],
      importantFormulae: [],
      commonMistakes: [],
      memoryTricks: [],
      revisionChecklist: [],
      difficulty: "beginner",
      difficultyScore: 30,
      estimatedStudyMinutes: Math.max(15, Math.round(document.sourceChars / 1800)),
      topicsCovered: 1,
      learningPath: [],
    };
  }

  const parsed = buildFromUnified(document, rawModel);

  const revisionChecklist = buildRevisionChecklist(parsed.revisionItems);

  const learningPath = buildLearningPath({
    difficulty: parsed.difficulty,
    difficultyScore: parsed.difficultyScore,
    sections: {
      summary: cachedSections.summary,
      notes: cachedSections.notes,
      questions: cachedSections.questions,
      flashcards: cachedSections.flashcards,
    },
    modelPath: parsed.learningPath,
    estimatedStudyMinutes: parsed.estimatedStudyMinutes,
  });

  const result = composeLearningHub({
    documentId: document.id,
    generatedAt: new Date().toISOString(),
    parsed,
    revisionChecklist,
    learningPath,
    cachedSections,
  });

  const provider = await getProvider();
  const model = process.env.OLLAMA_MODEL ?? "unknown";

  await writeLearningCache({
    documentId: document.id,
    userId: document.userId,
    action: "learning_hub",
    content: result as unknown as Json,
    provider: provider.id,
    model,
  });

  return result;
}

export async function getCachedLearningHub(
  document: WorkspaceDocument
): Promise<LearningHubResult | null> {
  const cached = await readLearningCache(
    document.id,
    document.userId,
    "learning_hub"
  );
  if (!cached) return null;
  return cached as unknown as LearningHubResult;
}

export type { LearningCacheAction };
