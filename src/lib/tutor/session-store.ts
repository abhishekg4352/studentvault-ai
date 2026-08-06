import "server-only";

import { createClient } from "@/lib/supabase/server";

import {
  ACTIVE_TUTOR_MODES,
  TUTOR_LIMITS,
  type TutorModeId,
} from "@/lib/tutor/constants";
import type {
  Misconception,
  TutorMessage,
  TutorSession,
  TutorSessionMeta,
} from "@/lib/tutor/types";

interface TutorSessionRow {
  id: string;
  user_id: string;
  document_id: string;
  mode: TutorModeId;
  title: string;
  messages: TutorMessage[];
  misconceptions: Misconception[];
  created_at: string;
  updated_at: string;
}

interface LearningHubCacheRow {
  content: unknown;
}

async function getAuthedClient() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

function mapRowToSession(row: TutorSessionRow): TutorSession {
  return {
    id: row.id,
    userId: row.user_id,
    documentId: row.document_id,
    mode: row.mode,
    title: row.title,
    messages: Array.isArray(row.messages) ? row.messages : [],
    misconceptions: Array.isArray(row.misconceptions) ? row.misconceptions : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function listSessionsForDocument(
  documentId: string,
  limit = 20
): Promise<TutorSessionMeta[]> {
  const { supabase, user } = await getAuthedClient();
  if (!user) return [];

  const { data, error } = await supabase
    .from("tutor_sessions")
    .select("id, mode, title, updated_at, messages")
    .eq("document_id", documentId)
    .order("updated_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];

  return data.map((row) => ({
    id: row.id,
    mode: row.mode as TutorModeId,
    title: row.title,
    updatedAt: row.updated_at,
    messageCount: Array.isArray(row.messages) ? row.messages.length : 0,
  }));
}

export async function getSession(
  sessionId: string
): Promise<TutorSession | null> {
  const { supabase, user } = await getAuthedClient();
  if (!user) return null;

  const { data, error } = await supabase
    .from("tutor_sessions")
    .select("*")
    .eq("id", sessionId)
    .maybeSingle<TutorSessionRow>();

  if (error || !data) return null;
  return mapRowToSession(data);
}

export async function createSession(input: {
  documentId: string;
  mode: TutorModeId;
  initialTitle?: string;
}): Promise<TutorSession | null> {
  const { supabase, user } = await getAuthedClient();
  if (!user) return null;

  if (!ACTIVE_TUTOR_MODES.includes(input.mode)) return null;

  const title = input.initialTitle?.trim() || "New session";

  const { data, error } = await supabase
    .from("tutor_sessions")
    .insert({
      user_id: user.id,
      document_id: input.documentId,
      mode: input.mode,
      title: title.slice(0, TUTOR_LIMITS.titleMax),
      messages: [],
      misconceptions: [],
    })
    .select("*")
    .single<TutorSessionRow>();

  if (error || !data) return null;

  return {
    id: data.id,
    userId: data.user_id,
    documentId: data.document_id,
    mode: data.mode,
    title: data.title,
    messages: [],
    misconceptions: [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function deleteSession(sessionId: string): Promise<boolean> {
  const { supabase, user } = await getAuthedClient();
  if (!user) return false;

  const { error } = await supabase
    .from("tutor_sessions")
    .delete()
    .eq("id", sessionId);

  return !error;
}

export async function patchSession(
  sessionId: string,
  patch: {
    title?: string;
    mode?: TutorModeId;
    resolveMisconceptionId?: string;
  }
): Promise<TutorSession | null> {
  const current = await getSession(sessionId);
  if (!current) return null;

  const { supabase, user } = await getAuthedClient();
  if (!user) return null;

  const nextMessages = current.messages;
  let nextMisconceptions = current.misconceptions;
  let nextTitle = current.title;
  let nextMode = current.mode;

  if (patch.title !== undefined) {
    nextTitle = patch.title.slice(0, TUTOR_LIMITS.titleMax);
  }

  if (patch.mode !== undefined && ACTIVE_TUTOR_MODES.includes(patch.mode)) {
    nextMode = patch.mode;
  }

  if (patch.resolveMisconceptionId) {
    nextMisconceptions = current.misconceptions.map((m) =>
      m.id === patch.resolveMisconceptionId ? { ...m, resolved: true } : m
    );
  }

  const { data, error } = await supabase
    .from("tutor_sessions")
    .update({
      title: nextTitle,
      mode: nextMode,
      messages: nextMessages,
      misconceptions: nextMisconceptions,
    })
    .eq("id", sessionId)
    .select("*")
    .single<TutorSessionRow>();

  if (error || !data) return null;
  return mapRowToSession(data);
}

export async function loadLearningHubSummary(
  supabase: Awaited<ReturnType<typeof getAuthedClient>>["supabase"],
  documentId: string
): Promise<{
  keyConcepts: string[];
  definitions: { term: string; definition: string }[];
  confidenceMap: { topic: string; confidence: number }[];
  learningPath?: { currentStage: string };
} | null> {
  const { data, error } = await supabase
    .from("workspace_outputs")
    .select("content")
    .eq("document_id", documentId)
    .eq("action", "learning_hub")
    .maybeSingle<LearningHubCacheRow>();

  if (error || !data || !data.content) return null;

  const content = data.content as Record<string, unknown> | null;
  if (!content || typeof content !== "object") return null;

  const dataField = (content as { data?: unknown }).data;
  if (!dataField || typeof dataField !== "object") return null;

  const hub = dataField as Record<string, unknown>;

  return {
    keyConcepts: Array.isArray(hub.keyConcepts)
      ? (hub.keyConcepts as unknown[]).map(String).slice(0, 6)
      : [],
    definitions: Array.isArray(hub.importantDefinitions)
      ? (hub.importantDefinitions as Array<Record<string, unknown>>).map((d) => ({
          term: String(d.term ?? ""),
          definition: String(d.definition ?? ""),
        }))
      : [],
    confidenceMap: Array.isArray(hub.confidenceMap)
      ? (hub.confidenceMap as Array<Record<string, unknown>>).map((c) => ({
          topic: String(c.topic ?? ""),
          confidence: Number(c.confidence ?? 0),
        }))
      : [],
    learningPath:
      hub.learningPath && typeof hub.learningPath === "object"
        ? {
            currentStage: String(
              (hub.learningPath as Record<string, unknown>).currentStage ?? ""
            ),
          }
        : undefined,
  };
}

export async function loadQuizResults(
  supabase: Awaited<ReturnType<typeof getAuthedClient>>["supabase"],
  documentId: string
): Promise<{
  confidenceMap: { topic: string; confidence: number }[];
} | null> {
  const { data, error } = await supabase
    .from("workspace_outputs")
    .select("content")
    .eq("document_id", documentId)
    .eq("action", "quiz_results")
    .maybeSingle<LearningHubCacheRow>();

  if (error || !data || !data.content) return null;

  const content = data.content as Record<string, unknown> | null;
  if (!content || typeof content !== "object") return null;

  const dataField = (content as { data?: unknown }).data;
  if (!dataField || typeof dataField !== "object") return null;

  const quizData = dataField as Record<string, unknown>;

  // Convert quiz topicScores to confidenceMap
  const topicScores = Array.isArray(quizData.topicScores)
    ? (quizData.topicScores as Array<Record<string, unknown>>)
    : [];

  const confidenceMap = topicScores.map((s) => ({
    topic: String(s.topic ?? ""),
    confidence: Number(s.accuracy ?? 0),
  }));

  return { confidenceMap };
}
