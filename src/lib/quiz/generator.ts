import "server-only";

import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { getProvider } from "@/lib/ai/providers";
import { buildDocumentContext } from "@/lib/workspace/context";
import { QUIZ_DEFAULTS, QUIZ_FORMAT_DISTRIBUTION } from "@/lib/quiz/constants";
import type {
  GenerateQuizOptions,
  QuizDifficultyPlan,
  QuizQuestion,
} from "@/lib/quiz/types";

const QUIZ_SYSTEM_PROMPT = `You are StudentVault AI's Quiz Generator.

You will receive the extracted text of an academic document plus a difficulty plan.
Return ONE JSON object containing exactly N quiz questions.

Rules:
- Output ONLY valid JSON. No prose, no markdown, no code fences.
- Strings are plain text (no markdown inside values).
- If the document is truncated, still produce your best output.

Schema:
{
  "questions": [
    {
      "id": "q1",
      "type": "mcq" | "true_false" | "fill_blank",
      "prompt": string,
      "options": string[],        // MCQ only; exactly 4
      "correct": string | string[],
      "explanation": string,
      "topic": string,
      "difficulty": "easy" | "medium" | "hard"
    }
  ]
}

Field constraints per type:

mcq:
- 4 distinct options (no "all of the above" / "none of the above")
- "correct" is exactly one of the options
- exactly one option is unambiguously correct

true_false:
- no "options" field
- "correct" is exactly "true" or "false"

fill_blank:
- no "options" field
- "correct" is an array of 1-4 accepted strings (case-insensitive, punctuation-tolerant)

Distribution:
- ~${QUIZ_FORMAT_DISTRIBUTION.mcq} MCQ, ~${QUIZ_FORMAT_DISTRIBUTION.true_false} true/false, ~${QUIZ_FORMAT_DISTRIBUTION.fill_blank} fill-in-the-blank
- Difficulty distribution per the plan provided in the user message
- Cover the document's main topics
- Bias toward the weak topics listed in the user message if present

Each "topic" should be a short noun phrase (1-4 words).
Each "explanation" should be 1-3 sentences citing the document.`;

function buildUserPrompt(
  options: GenerateQuizOptions,
  plan: QuizDifficultyPlan,
  weakTopics: string[]
): string {
  const count = options.questionCount ?? QUIZ_DEFAULTS.questionCount;
  const lines = [
    `Generate exactly ${count} questions covering the document.`,
    ``,
    `Difficulty plan:`,
    `- easy: ${plan.distribution.easy}`,
    `- medium: ${plan.distribution.medium}`,
    `- hard: ${plan.distribution.hard}`,
    ``,
  ];
  if (weakTopics.length > 0) {
    lines.push(
      `Weak topics (bias toward these): ${weakTopics.join(", ")}`,
      ``
    );
  }
  lines.push(
    `Return ONLY the JSON object. No prose before or after.`
  );
  return lines.join("\n");
}

interface RawQuestionInput {
  id?: unknown;
  type?: unknown;
  prompt?: unknown;
  options?: unknown;
  correct?: unknown;
  explanation?: unknown;
  topic?: unknown;
  difficulty?: unknown;
}

function coerceStringArray(input: unknown): string[] {
  if (Array.isArray(input)) return input.map((v) => String(v).trim()).filter(Boolean);
  if (typeof input === "string")
    return input
      .split(/\r?\n/)
      .map((s) => s.replace(/^[-*•\d.\s]+/, "").trim())
      .filter(Boolean);
  return [];
}

function normalizeQuestion(raw: unknown, index: number): QuizQuestion | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as RawQuestionInput;
  const type = String(o.type);
  const prompt = String(o.prompt ?? "").trim();
  const explanation = String(o.explanation ?? "").trim();
  const topic = String(o.topic ?? "general").trim() || "general";
  const difficulty =
    o.difficulty === "easy" || o.difficulty === "medium" || o.difficulty === "hard"
      ? o.difficulty
      : "medium";
  const id = String(o.id ?? `q${index + 1}`);

  if (!prompt || !explanation) return null;

  if (type === "mcq") {
    const options = coerceStringArray(o.options).slice(0, 4);
    if (options.length !== 4) return null;
    const correct = String(o.correct ?? "").trim();
    if (!options.includes(correct)) return null;
    return { id, type, prompt, options, correct, explanation, topic, difficulty };
  }

  if (type === "true_false") {
    const correct = String(o.correct ?? "").trim().toLowerCase();
    if (correct !== "true" && correct !== "false") return null;
    return { id, type, prompt, correct, explanation, topic, difficulty };
  }

  if (type === "fill_blank") {
    const correct = coerceStringArray(o.correct);
    if (correct.length === 0) return null;
    return { id, type, prompt, correct, explanation, topic, difficulty };
  }

  return null;
}

export async function generateQuizPayload(input: {
  documentName: string;
  documentText: string;
  options: GenerateQuizOptions;
  plan: QuizDifficultyPlan;
  weakTopics: string[];
}): Promise<{ questions: unknown[] }> {
  const provider = await getProvider();

  const documentContext = buildDocumentContext({
    name: input.documentName,
    extractedText: input.documentText,
  } as never);

  const baseSystem = `${QUIZ_SYSTEM_PROMPT}

Use the following extracted document as the authoritative source for every quiz question. Do not invent facts that are not supported by the document.

${documentContext}`;

  const userContent = buildUserPrompt(input.options, input.plan, input.weakTopics);

  let attempt = 0;
  const maxAttempts = 2;

  while (attempt < maxAttempts) {
    try {
      const system =
        attempt === 0
          ? baseSystem
          : `${baseSystem}\n\nCRITICAL: Respond with ONLY valid JSON containing a "questions" array. No prose, no markdown formatting, no code fences.`;

      let raw = "";
      for await (const delta of provider.chat(
        [{ role: "user", content: userContent }],
        { system, temperature: 0.4, format: "json" }
      )) {
        raw += delta;
      }

      const obj = parseJsonObjectFromModel(raw) as { questions?: unknown };
      if (!Array.isArray(obj.questions)) {
        throw new Error("Model output missing 'questions' array");
      }
      return { questions: obj.questions };
    } catch (err) {
      attempt += 1;
      if (attempt >= maxAttempts) {
        throw err;
      }
    }
  }

  throw new Error("Failed to generate quiz after retries");
}

export { normalizeQuestion };
