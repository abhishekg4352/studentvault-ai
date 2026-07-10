import "server-only";

import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { buildDocumentContext } from "@/lib/workspace/context";
import {
  computeDocumentMetrics,
  metricsToScore,
} from "@/lib/learning/analysis";
import {
  readLearningCache,
  writeLearningCache,
  type LearningCacheAction,
} from "@/lib/learning/cache";
import {
  buildLearningPath,
  buildRevisionChecklist,
  composeLearningHub,
  type RawLearningHubModel,
} from "@/lib/learning/planner";
import type {
  BuildLearningHubInput,
  LearningHubResult,
} from "@/lib/learning/types";
import type { WorkspaceDocument } from "@/types/workspace";

const UNIFIED_PROMPT = `You are StudentVault AI's learning engine.

You will receive the extracted text of an academic document.
Return ONE JSON object containing the entire learning analysis.

Rules:
- Output ONLY valid JSON. No prose, no markdown, no code fences.
- Strings are plain text (no markdown inside values).
- If truncated, still produce your best output.

Schema:
{
  "summary": string,
  "notes": { "sections": [{ "title": string, "bullets": string[] }] },
  "flashcards": { "cards": [{ "front": string, "back": string }] },
  "questions": { "questions": [{ "question": string, "answer": string }] },
  "keyConcepts": string[],
  "learningObjectives": string[],
  "examTopics": string[],
  "importantDefinitions": [{ "term": string, "definition": string }],
  "importantFormulae": string[],
  "commonMistakes": string[],
  "memoryTricks": string[],
  "revisionChecklist": string[],
  "difficulty": "beginner" | "intermediate" | "advanced",
  "difficultyScore": number,
  "estimatedStudyMinutes": number,
  "topicsCovered": number,
  "learningPath": [{ "type": string, "title": string, "description": string, "estimatedMinutes": number }]
}

Field constraints:
- "summary": 4–7 sentences.
- "notes.sections": 4–8 sections, each 3–7 bullets.
- "flashcards.cards": exactly 10.
- "questions.questions": exactly 7 (mix factual / applied / analytical).
- "keyConcepts": 5–10 concise noun phrases.
- "learningObjectives": 4–8 measurable outcomes starting with verbs.
- "examTopics": 4–8 themes likely tested.
- "importantDefinitions": 5–10 terms.
- "importantFormulae": include only if present; else empty array.
- "commonMistakes": 3–6 items.
- "memoryTricks": 3–6 mnemonics or recall hooks.
- "revisionChecklist": 5–10 actionable items.
- "difficulty": one of beginner / intermediate / advanced.
- "difficultyScore": 0–100.
- "estimatedStudyMinutes": 10–180 (use document length).
- "topicsCovered": positive integer.
- "learningPath": 5–8 steps in recommended study order.`;

function coerceStringArray(input: unknown): string[] {
  if (Array.isArray(input)) {
    return input.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof input === "string") {
    return input
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-*•\d.\s]+/, "").trim())
      .filter(Boolean);
  }
  return [];
}

function coerceDefinitions(
  input: unknown
): { term: string; definition: string }[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const o = item as Record<string, unknown>;
      const term = typeof o.term === "string" ? o.term.trim() : "";
      const definition =
        typeof o.definition === "string" ? o.definition.trim() : "";
      if (!term || !definition) return null;
      return { term, definition };
    })
    .filter((v): v is { term: string; definition: string } => v !== null)
    .slice(0, 10);
}

function coerceNotes(
  input: unknown
): { title: string; bullets: string[] }[] {
  if (!input || typeof input !== "object") return [];
  const obj = input as Record<string, unknown>;
  const sections = Array.isArray(obj.sections) ? obj.sections : [];
  return sections
    .map((s) => {
      if (!s || typeof s !== "object") return null;
      const o = s as Record<string, unknown>;
      const title = typeof o.title === "string" ? o.title.trim() : "";
      const bullets = coerceStringArray(o.bullets);
      if (!title || bullets.length === 0) return null;
      return { title, bullets };
    })
    .filter((v): v is { title: string; bullets: string[] } => v !== null)
    .slice(0, 8);
}

function coerceFlashcards(input: unknown): { front: string; back: string }[] {
  if (!input || typeof input !== "object") return [];
  const obj = input as Record<string, unknown>;
  const cards = Array.isArray(obj.cards) ? obj.cards : [];
  return cards
    .map((c) => {
      if (!c || typeof c !== "object") return null;
      const o = c as Record<string, unknown>;
      const front = typeof o.front === "string" ? o.front.trim() : "";
      const back = typeof o.back === "string" ? o.back.trim() : "";
      if (!front || !back) return null;
      return { front, back };
    })
    .filter((v): v is { front: string; back: string } => v !== null)
    .slice(0, 10);
}

function coerceQuestions(
  input: unknown
): { question: string; answer: string }[] {
  if (!input || typeof input !== "object") return [];
  const obj = input as Record<string, unknown>;
  const qs = Array.isArray(obj.questions) ? obj.questions : [];
  return qs
    .map((q) => {
      if (!q || typeof q !== "object") return null;
      const o = q as Record<string, unknown>;
      const question =
        typeof o.question === "string" ? o.question.trim() : "";
      const answer = typeof o.answer === "string" ? o.answer.trim() : "";
      if (!question || !answer) return null;
      return { question, answer };
    })
    .filter((v): v is { question: string; answer: string } => v !== null)
    .slice(0, 7);
}

function coerceLearningPath(
  input: unknown
): { type: string; title: string; description: string; estimatedMinutes: number }[] {
  if (!Array.isArray(input)) return [];
  return input
    .map((s) => {
      if (!s || typeof s !== "object") return null;
      const o = s as Record<string, unknown>;
      const type = typeof o.type === "string" ? o.type.trim() : "";
      const title = typeof o.title === "string" ? o.title.trim() : "";
      const description =
        typeof o.description === "string" ? o.description.trim() : "";
      const estimatedMinutes =
        typeof o.estimatedMinutes === "number" && o.estimatedMinutes > 0
          ? Math.round(o.estimatedMinutes)
          : 5;
      if (!type || !title) return null;
      return { type, title, description, estimatedMinutes };
    })
    .filter(
      (
        v
      ): v is {
        type: string;
        title: string;
        description: string;
        estimatedMinutes: number;
      } => v !== null
    )
    .slice(0, 8);
}

function extractJsonObject(raw: string): unknown {
  return parseJsonObjectFromModel(raw);
}

function normalizeDifficulty(
  raw: unknown,
  fallbackScore: number
): "beginner" | "intermediate" | "advanced" {
  if (raw === "beginner" || raw === "intermediate" || raw === "advanced") {
    return raw;
  }
  if (fallbackScore < 35) return "beginner";
  if (fallbackScore < 70) return "intermediate";
  return "advanced";
}

async function runUnifiedModel(doc: WorkspaceDocument): Promise<unknown> {
  const provider = getProvider();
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
      return extractJsonObject(raw);
    } catch (err) {
      attempt += 1;
      if (attempt >= maxAttempts) {
        throw err; // Re-throw on final attempt to trigger fallback logic
      }
    }
  }
  
  throw new Error("Failed to generate learning hub after retries");
}

function buildFromUnified(
  doc: WorkspaceDocument,
  parsed: unknown
): RawLearningHubModel {
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Model output was not a JSON object");
  }
  const obj = parsed as Record<string, unknown>;

  const summary = typeof obj.summary === "string" ? obj.summary.trim() : "";
  const notes = coerceNotes(obj.notes);
  const flashcards = coerceFlashcards(obj.flashcards);
  const questions = coerceQuestions(obj.questions);
  const keyConcepts = coerceStringArray(obj.keyConcepts).slice(0, 10);
  const learningObjectives = coerceStringArray(obj.learningObjectives).slice(0, 8);
  const examTopics = coerceStringArray(obj.examTopics).slice(0, 8);
  const definitions = coerceDefinitions(obj.importantDefinitions);
  const formulae = coerceStringArray(obj.importantFormulae).slice(0, 10);
  const commonMistakes = coerceStringArray(obj.commonMistakes).slice(0, 6);
  const memoryTricks = coerceStringArray(obj.memoryTricks).slice(0, 6);
  const revisionItems = coerceStringArray(obj.revisionChecklist).slice(0, 10);
  const path = coerceLearningPath(obj.learningPath);

  const metrics = computeDocumentMetrics(doc);
  const heuristic = metricsToScore(metrics);

  const difficultyScore =
    typeof obj.difficultyScore === "number"
      ? Math.min(Math.max(Math.round(obj.difficultyScore), 0), 100)
      : heuristic.difficultyScore;

  const difficulty = normalizeDifficulty(obj.difficulty, difficultyScore);

  const estimatedStudyMinutes =
    typeof obj.estimatedStudyMinutes === "number" && obj.estimatedStudyMinutes > 0
      ? Math.min(Math.round(obj.estimatedStudyMinutes), 240)
      : Math.max(15, Math.round(doc.sourceChars / 1800));

  const topicsCovered =
    typeof obj.topicsCovered === "number" && obj.topicsCovered > 0
      ? Math.round(obj.topicsCovered)
      : metrics.estimatedTopics;

  return {
    summary,
    notes,
    flashcards,
    questions,
    keyConcepts,
    learningObjectives,
    examTopics,
    importantDefinitions: definitions,
    importantFormulae: formulae,
    commonMistakes,
    memoryTricks,
    revisionItems,
    difficulty,
    difficultyScore,
    estimatedStudyMinutes,
    topicsCovered,
    learningPath: path,
    studyReadinessScore: heuristic.studyReadinessScore,
  };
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
      return cached as LearningHubResult;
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
    console.error("AI Unified Model generation failed or timed out:", err);
    // Fall back to reading cached outputs or return a default empty model
    const [cachedSummary, cachedNotes, cachedFlashcards, cachedQuestions] = await Promise.all([
      readLearningCache(document.id, document.userId, "summary"),
      readLearningCache(document.id, document.userId, "notes"),
      readLearningCache(document.id, document.userId, "flashcards"),
      readLearningCache(document.id, document.userId, "questions"),
    ]);

    rawModel = {
      summary: (cachedSummary as Record<string, unknown>)?.summary as string || "Summary could not be generated. Please try again.",
      notes: cachedNotes || { sections: [] },
      flashcards: cachedFlashcards || { cards: [] },
      questions: cachedQuestions || { questions: [] },
      keyConcepts: (cachedSummary as Record<string, unknown>)?.keyConcepts as string[] || [],
      learningObjectives: [],
      examTopics: (cachedSummary as Record<string, unknown>)?.examTopics as string[] || [],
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

  const provider = getProvider();
  const model = process.env.OLLAMA_MODEL ?? "unknown";

  await writeLearningCache({
    documentId: document.id,
    userId: document.userId,
    action: "learning_hub",
    content: result,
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
  return cached as LearningHubResult;
}

export type { LearningCacheAction };
