import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getProvider } from "@/lib/ai/providers";
import { parseJsonObjectFromModel } from "@/lib/ai/json";
import { buildDocumentContext } from "@/lib/workspace/context";
import type {
  FlashcardsResult,
  NotesResult,
  QuestionsResult,
  SummaryResult,
  WorkspaceAction,
  WorkspaceDocument,
} from "@/types/workspace";

const BASE_SYSTEM_PROMPT = `You are StudentVault AI's workspace assistant.

You will receive the extracted text of a single academic PDF (lecture notes, textbook chapter, or study guide) followed by a task instruction.

Rules for ALL outputs:
- Respond with ONLY a single JSON object — no prose, no markdown, no code fences.
- Do not wrap the JSON in \`\`\` blocks.
- Strings must be plain text (no markdown inside values).
- If the text appears truncated or insufficient, still produce your best output.`;

const SUMMARY_USER_PROMPT = `Task: Produce a structured study summary of the document.

Return a JSON object with exactly these fields:
{
  "summary": string,
  "keyConcepts": string[],
  "examTopics": string[],
  "practiceQuestions": string[]
}

Field constraints:
- "summary": 3 to 6 sentences of plain prose.
- "keyConcepts": 5 to 10 concise noun phrases (3–8 words each).
- "examTopics": 3 to 7 themes most likely to appear on an exam.
- "practiceQuestions": exactly 5 questions that test understanding (mix factual and applied).`;

const NOTES_USER_PROMPT = `Task: Produce organized study notes for the document.

Return a JSON object with exactly this shape:
{
  "sections": [
    { "title": string, "bullets": string[] },
    ...
  ]
}

Field constraints:
- 4 to 8 sections total.
- Each section title is 2 to 6 words.
- Each section has 3 to 7 bullet points.
- Each bullet is a single concise sentence (no nested lists, no markdown).
- Order sections from foundational concepts to applied concepts.`;

const QUESTIONS_USER_PROMPT = `Task: Generate practice questions and answers for the document.

Return a JSON object with exactly this shape:
{
  "questions": [
    { "question": string, "answer": string },
    ...
  ]
}

Field constraints:
- Exactly 7 questions.
- Mix of factual recall (2–3), applied/comprehension (2–3), and analytical (1–2).
- Each "answer" must be 2 to 5 sentences of clear explanation.
- Do NOT include question numbers or letters in the strings.`;

const FLASHCARDS_USER_PROMPT = `Task: Generate flashcards for active recall from the document.

Return a JSON object with exactly this shape:
{
  "cards": [
    { "front": string, "back": string },
    ...
  ]
}

Field constraints:
- Exactly 10 cards.
- "front" is a single short prompt (a term, a definition request, or a focused question, max 12 words).
- "back" is a concise answer (1 to 3 sentences).
- Cards should cover the most important concepts and definitions.`;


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

function extractJsonObject(raw: string): unknown {
  return parseJsonObjectFromModel(raw);
}

async function runStructured(
  doc: WorkspaceDocument,
  userPrompt: string
): Promise<unknown> {
  const provider = getProvider();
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

      return extractJsonObject(raw);
    } catch (err) {
      attempt += 1;
      if (attempt >= maxAttempts) {
        throw err; // Re-throw on final attempt to trigger error handling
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

function buildServerClient() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        async getAll() {
          const store = await cookieStore;
          return store.getAll();
        },
        async setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
          const store = await cookieStore;
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              store.set(name, value, options)
            );
          } catch {
            // no-op
          }
        },
      },
    }
  );
}

async function readCachedOutput(
  documentId: string,
  userId: string,
  action: WorkspaceAction
): Promise<unknown | null> {
  try {
    const supabase = await buildServerClient();
    const { data, error } = await supabase
      .from("workspace_outputs")
      .select("content")
      .eq("document_id", documentId)
      .eq("user_id", userId)
      .eq("action", action)
      .maybeSingle<{ content: unknown }>();

    if (error || !data) return null;
    return data.content ?? null;
  } catch {
    return null;
  }
}

async function writeCachedOutput(params: {
  documentId: string;
  userId: string;
  action: WorkspaceAction;
  content: unknown;
  provider: string;
  model: string;
}): Promise<void> {
  try {
    const supabase = await buildServerClient();
    await supabase.from("workspace_outputs").upsert(
      {
        document_id: params.documentId,
        user_id: params.userId,
        action: params.action,
        content: params.content as never,
        provider: params.provider,
        model: params.model,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: "document_id,action",
      }
    );
  } catch {
    // Cache failures must never fail the request.
  }
}

async function generateWithCache<T>(params: {
  doc: WorkspaceDocument;
  action: WorkspaceAction;
  regenerate: boolean;
  generate: (doc: WorkspaceDocument) => Promise<T>;
}): Promise<T> {
  const { doc, action, regenerate, generate } = params;

  if (!regenerate) {
    const cached = await readCachedOutput(doc.id, doc.userId, action);
    if (cached !== null && cached !== undefined) {
      return cached as T;
    }
  }

  const fresh = await generate(doc);

  const provider = getProvider();
  const providerId = provider.id;
  const modelEnv = process.env.OLLAMA_MODEL ?? "unknown";

  void writeCachedOutput({
    documentId: doc.id,
    userId: doc.userId,
    action,
    content: fresh,
    provider: providerId,
    model: modelEnv,
  });

  return fresh;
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
      try {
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
      } catch {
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
      try {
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
      } catch {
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
      try {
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
      } catch {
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
      try {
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
      } catch {
    },
  });
}
