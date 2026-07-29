import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { DocumentManager } from "@/lib/workspace/document";
import { QUIZ_DEFAULTS, QUIZ_VERSION } from "@/lib/quiz/constants";
import {
  adjustForWeakTopics,
  calculateDifficulty,
  planDifficulty,
} from "@/lib/quiz/difficulty";
import {
  generateQuizPayload,
  normalizeQuestion,
} from "@/lib/quiz/generator";
import type {
  GenerateQuizOptions,
  QuizPayload,
} from "@/lib/quiz/types";

interface LearningHubCacheRow {
  content: unknown;
}

interface CachedQuizRow {
  content: unknown;
}

async function getAuthedSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // no-op
          }
        },
      },
    }
  );
}

async function loadLearningHubSummary(
  supabase: Awaited<ReturnType<typeof getAuthedSupabase>>,
  documentId: string
): Promise<{ weakTopics: string[] }> {
  const { data, error } = await supabase
    .from("workspace_outputs")
    .select("content")
    .eq("document_id", documentId)
    .eq("action", "learning_hub")
    .maybeSingle<LearningHubCacheRow>();

  if (error || !data || !data.content) return { weakTopics: [] };

  const content = data.content as { data?: { confidenceMap?: unknown } } | null;
  if (!content?.data) return { weakTopics: [] };

  const map = content.data.confidenceMap;
  if (!Array.isArray(map)) return { weakTopics: [] };

  const sorted = [...(map as Array<{ topic: string; confidence: number }>)]
    .sort((a, b) => a.confidence - b.confidence)
    .slice(0, 3)
    .map((c) => c.topic);

  return { weakTopics: sorted };
}

async function readCachedQuiz(
  supabase: Awaited<ReturnType<typeof getAuthedSupabase>>,
  documentId: string
): Promise<QuizPayload | null> {
  const { data, error } = await supabase
    .from("workspace_outputs")
    .select("content")
    .eq("document_id", documentId)
    .eq("action", "quiz")
    .maybeSingle<CachedQuizRow>();

  if (error || !data || !data.content) return null;
  const content = data.content as QuizPayload | null;
  if (!content || content.version !== QUIZ_VERSION) return null;
  return content;
}

async function writeCachedQuiz(
  supabase: Awaited<ReturnType<typeof getAuthedSupabase>>,
  documentId: string,
  userId: string,
  payload: QuizPayload
): Promise<void> {
  try {
    await supabase.from("workspace_outputs").upsert(
      {
        document_id: documentId,
        user_id: userId,
        action: "quiz",
        content: payload as never,
        provider: process.env.AI_PROVIDER ?? "ollama",
        model: process.env.OLLAMA_MODEL ?? "llama3.1:8b",
        updated_at: new Date().toISOString(),
      },
      { onConflict: "document_id,action" }
    );
  } catch {
    // Cache failures must never break quiz flow.
  }
}

function clampQuestionCount(value: number | undefined): number {
  if (!value || Number.isNaN(value)) return QUIZ_DEFAULTS.questionCount;
  return Math.min(
    QUIZ_DEFAULTS.questionCountMax,
    Math.max(QUIZ_DEFAULTS.questionCountMin, Math.round(value))
  );
}

export async function generateQuiz(
  documentId: string,
  options: GenerateQuizOptions = {}
): Promise<QuizPayload> {
  const supabase = await getAuthedSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Unauthorized");
  }

  if (!options.regenerate) {
    const cached = await readCachedQuiz(supabase, documentId);
    if (cached) return cached;
  }

  const document = await DocumentManager.shared.load(documentId);
  if (!document) throw new Error("Document not found");
  if (document.userId !== user.id) throw new Error("Forbidden");

  const summary = await loadLearningHubSummary(supabase, documentId);
  const weakTopics = summary.weakTopics;
  type DocumentWithMetadata = { metadata?: { confidenceMap?: unknown } };
  const metadata = (document as DocumentWithMetadata).metadata;
  const confidenceMap = Array.isArray(metadata?.confidenceMap)
    ? (metadata.confidenceMap as Array<{
        topic: string;
        confidence: number;
      }>)
    : undefined;

  const baseLevel = calculateDifficulty(confidenceMap);

  const count = clampQuestionCount(options.questionCount);
  let plan = planDifficulty(baseLevel, count);
  if (options.weakTopicBoost !== false && weakTopics.length > 0) {
    plan = adjustForWeakTopics(plan, weakTopics);
  }

  const { questions: rawQuestions } = await generateQuizPayload({
    documentName: document.name,
    documentText: document.extractedText,
    options: { ...options, questionCount: count },
    plan,
    weakTopics,
  });

  const normalized = rawQuestions
    .map((q, i) => normalizeQuestion(q, i))
    .filter((q): q is NonNullable<typeof q> => q !== null)
    .slice(0, count);

  const payload: QuizPayload = {
    version: QUIZ_VERSION,
    documentId,
    generatedAt: new Date().toISOString(),
    questions: normalized,
    difficulty: baseLevel,
    weakTopics,
    sourceChars: document.sourceChars,
    truncated: document.truncated,
  };

  await writeCachedQuiz(supabase, documentId, user.id, payload);

  return payload;
}

export async function getCachedQuiz(
  documentId: string
): Promise<QuizPayload | null> {
  const supabase = await getAuthedSupabase();
  return readCachedQuiz(supabase, documentId);
}
