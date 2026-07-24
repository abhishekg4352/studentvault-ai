import "server-only";

import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { coerceStringArray } from "@/lib/utils";
import { buildDocumentContext } from "@/lib/workspace/context";
import { generateWithCache } from "@/lib/workspace/cache";
import {
  BASE_SYSTEM_PROMPT,
  SUMMARY_USER_PROMPT,
  NOTES_USER_PROMPT,
  QUESTIONS_USER_PROMPT,
  FLASHCARDS_USER_PROMPT,
} from "@/lib/workspace/prompts";
import type {
  FlashcardsResult,
  NotesResult,
  QuestionsResult,
  SummaryResult,
  WorkspaceDocument,
} from "@/types/workspace";

async function runStructured(
  doc: WorkspaceDocument,
  userPrompt: string
): Promise<unknown> {
  const provider = await getProvider();
  let attempt = 0;
  const maxAttempts = 2;

  while (attempt < maxAttempts) {
    try {
      const system = attempt === 0
        ? `${BASE_SYSTEM_PROMPT}\n\nUse the following extracted document as the authoritative source for this task. Do not answer from general knowledge when the document contains relevant information.\n\n${buildDocumentContext(doc)}`
        : `${BASE_SYSTEM_PROMPT}\n\nUse the following extracted document as the authoritative source for this task. Do not answer from general knowledge when the document contains relevant information.\n\n${buildDocumentContext(doc)}\n\nCRITICAL: Respond with ONLY valid JSON. No preamble, no explanation, no markdown formatting, no code fences.`;
      
      const userContent = `${userPrompt}\n\nReturn ONLY the JSON object.`;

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

  throw new Error("Failed to generate structured output after retries");
}

function ensureObject(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Model output was not a JSON object");
  }
  return value as Record<string, unknown>;
}

export async function generateSummary(
  doc: WorkspaceDocument,
  options: { regenerate?: boolean } = {}
): Promise<SummaryResult> {
  const regenerate = options.regenerate === true;

  return generateWithCache<SummaryResult>({
    doc,
    action: "summary",
    regenerate,
    generate: async (d) => {
      const parsed = await runStructured(d, SUMMARY_USER_PROMPT);
      const obj = ensureObject(parsed);

      const summary = typeof obj.summary === "string" ? obj.summary.trim() : "";
      const keyConcepts = coerceStringArray(obj.keyConcepts).slice(0, 10);
      const examTopics = coerceStringArray(obj.examTopics).slice(0, 7);
      const practiceQuestions = coerceStringArray(obj.practiceQuestions).slice(0, 5);

      return {
        summary,
        keyConcepts,
        examTopics,
        practiceQuestions,
        truncated: d.truncated,
        sourceChars: d.sourceChars,
      };
    },
  });
}

export async function generateNotes(
  doc: WorkspaceDocument,
  options: { regenerate?: boolean } = {}
): Promise<NotesResult> {
  const regenerate = options.regenerate === true;

  return generateWithCache<NotesResult>({
    doc,
    action: "notes",
    regenerate,
    generate: async (d) => {
      const parsed = await runStructured(d, NOTES_USER_PROMPT);
      const obj = ensureObject(parsed);

      const rawSections = Array.isArray(obj.sections) ? obj.sections : [];
      const sections = rawSections
        .map((s) => {
          if (!s || typeof s !== "object") return null;
          const section = s as Record<string, unknown>;
          const title =
            typeof section.title === "string" ? section.title.trim() : "";
          const bullets = coerceStringArray(section.bullets).slice(0, 7);
          if (!title || bullets.length === 0) return null;
          return { title, bullets };
        })
        .filter((s): s is { title: string; bullets: string[] } => s !== null)
        .slice(0, 8);

      return { sections };
    },
  });
}

export async function generateQuestions(
  doc: WorkspaceDocument,
  options: { regenerate?: boolean } = {}
): Promise<QuestionsResult> {
  const regenerate = options.regenerate === true;

  return generateWithCache<QuestionsResult>({
    doc,
    action: "questions",
    regenerate,
    generate: async (d) => {
      const parsed = await runStructured(d, QUESTIONS_USER_PROMPT);
      const obj = ensureObject(parsed);

      const rawQuestions = Array.isArray(obj.questions) ? obj.questions : [];
      const questions = rawQuestions
        .map((q) => {
          if (!q || typeof q !== "object") return null;
          const item = q as Record<string, unknown>;
          const question =
            typeof item.question === "string" ? item.question.trim() : "";
          const answer = typeof item.answer === "string" ? item.answer.trim() : "";
          if (!question || !answer) return null;
         
          return { question, answer };
        })
        .filter((q): q is { question: string; answer: string } => q !== null)
        .slice(0, 7);

      return { questions };
    },
  });
}

export async function generateFlashcards(
  doc: WorkspaceDocument,
  options: { regenerate?: boolean } = {}
): Promise<FlashcardsResult> {
  const regenerate = options.regenerate === true;

  return generateWithCache<FlashcardsResult>({
    doc,
    action: "flashcards",
    regenerate,
    generate: async (d) => {
      const parsed = await runStructured(d, FLASHCARDS_USER_PROMPT);
      const obj = ensureObject(parsed);

      const rawCards = Array.isArray(obj.cards) ? obj.cards : [];
      const cards = rawCards
        .map((c) => {
          if (!c || typeof c !== "object") return null;
            const item = c as Record<string, unknown>;
            const front =
              typeof item.front === "string" ? item.front.trim() : "";
            const back = typeof item.back === "string" ? item.back.trim() : "";
            if (!front || !back) return null;
            return { front, back };
          })
          .filter((c): c is { front: string; back: string } => c !== null)
          .slice(0, 10);

        return { cards };
    },
  });
}
