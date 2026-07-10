import "server-only";

import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import {
  ACTIVE_TUTOR_MODES,
  CONFIDENCE_LEVELS,
  MAX_TITLE_LENGTH,
  TUTOR_LIMITS,
  TUTOR_MODE_IDS,
  TUTOR_VERSION,
  type ConfidenceLevel,
  type TutorModeId,
} from "@/lib/tutor/constants";
import { getTutorMode, getRecentMessages } from "@/lib/tutor/modes";
import {
  buildPersonalizationContext,
  buildPersonalizedSystemPrompt,
  type LearningHubSummary,
} from "@/lib/tutor/personalization";
import type {
  Misconception,
  PersonalizationContext,
  TutorCompletePayload,
  TutorMessage,
  TutorSession,
  TutorSessionMeta,
} from "@/lib/tutor/types";
import type { WorkspaceDocument } from "@/types/workspace";

interface LearningHubCacheRow {
  content: unknown;
}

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

async function getAuthedClient() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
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

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return { supabase, user };
}

function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function clampConfidence(value: unknown): ConfidenceLevel {
  if (
    value === CONFIDENCE_LEVELS[0] ||
    value === CONFIDENCE_LEVELS[1] ||
    value === CONFIDENCE_LEVELS[2]
  ) {
    return value;
  }
  return "extended";
}

function generateTitle(firstUserMessage: string, documentName: string): string {
  const trimmed = firstUserMessage.trim().replace(/\s+/g, " ");
  const base = trimmed || documentName;
  if (base.length <= MAX_TITLE_LENGTH) return base;
  return base.slice(0, MAX_TITLE_LENGTH - 1).trimEnd() + "…";
}

async function loadLearningHubSummary(
  supabase: Awaited<ReturnType<typeof getAuthedClient>>["supabase"],
  documentId: string
): Promise<LearningHubSummary | null> {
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

  return {
    id: data.id,
    userId: data.user_id,
    documentId: data.document_id,
    mode: data.mode,
    title: data.title,
    messages: Array.isArray(data.messages) ? data.messages : [],
    misconceptions: Array.isArray(data.misconceptions) ? data.misconceptions : [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function createSession(input: {
  documentId: string;
  mode: TutorModeId;
  initialTitle?: string;
}): Promise<TutorSession | null> {
  const { supabase, user } = await getAuthedClient();
  if (!user) return null;

  if (!ACTIVE_TUTOR_MODES.includes(input.mode)) {
    return null;
  }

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

  return {
    id: data.id,
    userId: data.user_id,
    documentId: data.document_id,
    mode: data.mode,
    title: data.title,
    messages: Array.isArray(data.messages) ? data.messages : [],
    misconceptions: Array.isArray(data.misconceptions) ? data.misconceptions : [],
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function aiTutorChat(input: {
  sessionId: string;
  userMessage: string;
}): Promise<{
  fullResponse: string;
  payload: TutorCompletePayload;
  updatedSession: TutorSession;
}> {
  const session = await getSession(input.sessionId);
  if (!session) {
    throw new Error("Session not found");
  }

  const document: WorkspaceDocument | null = await DocumentManager.shared.load(
    session.documentId
  );
  if (!document) {
    throw new Error("Document not found");
  }

  const { supabase, user } = await getAuthedClient();
  if (!user || user.id !== session.userId) {
    throw new Error("Unauthorized");
  }

  const hub = await loadLearningHubSummary(supabase, session.documentId);
  const personalization = buildPersonalizationContext(document, hub);

  const mode = getTutorMode(session.mode);
  const recent = getRecentMessages(session.messages);

  const systemPrompt = buildPersonalizedSystemPrompt(
    personalization,
    mode.systemInstructions()
  );

  const provider = getProvider();

  const messages = [
    ...recent.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: input.userMessage.slice(0, TUTOR_LIMITS.messageMax) },
  ];

  let fullResponse = "";
  for await (const delta of provider.chat(messages, { system: systemPrompt })) {
    fullResponse += delta;
  }

  const exchange = {
    userMessage: input.userMessage,
    assistantMessage: fullResponse,
  };

  const detectedMisconception = mode.detectMisconception(exchange, personalization);
  const confidence = clampConfidence(
    mode.detectConfidence(fullResponse, [
      ...personalization.keyConcepts,
      ...personalization.definitionTerms,
    ])
  );
  const followUps = mode.generateFollowUps(fullResponse, personalization);

  const userMessageRecord: TutorMessage = {
    id: generateId(),
    role: "user",
    content: input.userMessage.slice(0, TUTOR_LIMITS.messageMax),
    createdAt: new Date().toISOString(),
  };

  const assistantMessageRecord: TutorMessage = {
    id: generateId(),
    role: "assistant",
    content: fullResponse,
    createdAt: new Date().toISOString(),
    confidence,
    followUps,
  };

  const updatedMessages: TutorMessage[] = [
    ...session.messages,
    userMessageRecord,
    assistantMessageRecord,
  ];

  const updatedMisconceptions: Misconception[] = detectedMisconception
    ? [...session.misconceptions, detectedMisconception]
    : session.misconceptions;

  const shouldSetTitle =
    session.messages.length === 0 || session.title === "New session";

  const nextTitle = shouldSetTitle
    ? generateTitle(input.userMessage, document.name)
    : session.title;

  const { data: updatedRow, error: updateError } = await supabase
    .from("tutor_sessions")
    .update({
      title: nextTitle,
      messages: updatedMessages,
      misconceptions: updatedMisconceptions,
    })
    .eq("id", session.id)
    .select("*")
    .single<TutorSessionRow>();

  if (updateError || !updatedRow) {
    throw new Error("Failed to persist tutor session");
  }

  const updatedSession: TutorSession = {
    id: updatedRow.id,
    userId: updatedRow.user_id,
    documentId: updatedRow.document_id,
    mode: updatedRow.mode,
    title: updatedRow.title,
    messages: Array.isArray(updatedRow.messages) ? updatedRow.messages : [],
    misconceptions: Array.isArray(updatedRow.misconceptions)
      ? updatedRow.misconceptions
      : [],
    createdAt: updatedRow.created_at,
    updatedAt: updatedRow.updated_at,
  };

  const payload: TutorCompletePayload = {
    message: assistantMessageRecord,
    misconceptions: detectedMisconception ? [detectedMisconception] : [],
    title: nextTitle,
  };

  return { fullResponse, payload, updatedSession };
}

export async function aiTutorChatStream(input: {
  sessionId: string;
  userMessage: string;
}): Promise<ReadableStream<Uint8Array>> {
  const session = await getSession(input.sessionId);
  if (!session) {
    throw new Error("Session not found");
  }

  const document: WorkspaceDocument | null = await DocumentManager.shared.load(
    session.documentId
  );
  if (!document) {
    throw new Error("Document not found");
  }

  const { supabase, user } = await getAuthedClient();
  if (!user || user.id !== session.userId) {
    throw new Error("Unauthorized");
  }

  const hub = await loadLearningHubSummary(supabase, session.documentId);
  const personalization = buildPersonalizationContext(document, hub);
  const mode = getTutorMode(session.mode);
  const recent = getRecentMessages(session.messages);
  const systemPrompt = buildPersonalizedSystemPrompt(
    personalization,
    mode.systemInstructions()
  );
  const provider = getProvider();

  const messages = [
    ...recent.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: input.userMessage.slice(0, TUTOR_LIMITS.messageMax) },
  ];

  const encoder = new TextEncoder();

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      let fullResponse = "";
      try {
        for await (const delta of provider.chat(messages, { system: systemPrompt })) {
          fullResponse += delta;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "delta", delta })}\n\n`)
          );
        }

        const exchange = {
          userMessage: input.userMessage,
          assistantMessage: fullResponse,
        };
        const detectedMisconception = mode.detectMisconception(
          exchange,
          personalization
        );
        const confidence = clampConfidence(
          mode.detectConfidence(fullResponse, [
            ...personalization.keyConcepts,
            ...personalization.definitionTerms,
          ])
        );
        const followUps = mode.generateFollowUps(fullResponse, personalization);

        const userMessageRecord: TutorMessage = {
          id: generateId(),
          role: "user",
          content: input.userMessage.slice(0, TUTOR_LIMITS.messageMax),
          createdAt: new Date().toISOString(),
        };
        const assistantMessageRecord: TutorMessage = {
          id: generateId(),
          role: "assistant",
          content: fullResponse,
          createdAt: new Date().toISOString(),
          confidence,
          followUps,
        };

        const updatedMessages: TutorMessage[] = [
          ...session.messages,
          userMessageRecord,
          assistantMessageRecord,
        ];

        const updatedMisconceptions: Misconception[] = detectedMisconception
          ? [...session.misconceptions, detectedMisconception]
          : session.misconceptions;

        const shouldSetTitle =
          session.messages.length === 0 || session.title === "New session";

        const nextTitle = shouldSetTitle
          ? generateTitle(input.userMessage, document.name)
          : session.title;

        const { data: updatedRow, error: updateError } = await supabase
          .from("tutor_sessions")
          .update({
            title: nextTitle,
            messages: updatedMessages,
            misconceptions: updatedMisconceptions,
          })
          .eq("id", session.id)
          .select("*")
          .single<TutorSessionRow>();

        if (updateError || !updatedRow) {
          throw new Error("Failed to persist tutor session");
        }

        const payload: TutorCompletePayload = {
          message: assistantMessageRecord,
          misconceptions: detectedMisconception ? [detectedMisconception] : [],
          title: nextTitle,
        };

        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "complete", payload })}\n\n`
          )
        );
        controller.close();
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "error", error: message })}\n\n`
          )
        );
        controller.close();
      }
    },
  });
}

export const TUTOR_ENGINE_META = {
  version: TUTOR_VERSION,
  supportedModes: ACTIVE_TUTOR_MODES,
  defaultMode: TUTOR_MODE_IDS.EXPLAIN,
} as const;

export type { PersonalizationContext };
