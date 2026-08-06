import "server-only";

import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import { createClient } from "@/lib/supabase/server";
import { generateId } from "@/lib/utils";

import {
  CONFIDENCE_LEVELS,
  MAX_TITLE_LENGTH,
  TUTOR_LIMITS,
  type ConfidenceLevel,
} from "@/lib/tutor/constants";
import { getTutorMode, getRecentMessages } from "@/lib/tutor/modes";
import {
  buildPersonalizationContext,
  buildPersonalizedSystemPrompt,
} from "@/lib/tutor/personalization";
import { buildStudentContextBlock } from "@/lib/profile/profile";
import {
  getSession,
  loadLearningHubSummary,
  loadQuizResults,
} from "@/lib/tutor/session-store";
import type {
  Misconception,
  TutorCompletePayload,
  TutorMessage,
  TutorSession,
} from "@/lib/tutor/types";
import type { WorkspaceDocument } from "@/types/workspace";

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

export async function* aiTutorChatStream(input: {
  sessionId: string;
  userMessage: string;
}): AsyncIterable<string> {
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

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.id !== session.userId) {
    throw new Error("Unauthorized");
  }

  const hub = await loadLearningHubSummary(supabase, session.documentId);
  const quizResults = await loadQuizResults(supabase, session.documentId);
  
  // Merge quiz results with learning hub data
  const mergedHub = quizResults 
    ? { ...hub, confidenceMap: quizResults.confidenceMap }
    : hub;
    
  const personalization = buildPersonalizationContext(document, mergedHub);

  // Let the tutor know exactly who it's teaching (school vs BTech vs UPSC…).
  const { data: studentProfile } = await supabase
    .from("student_profile")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  const studentContextBlock = buildStudentContextBlock(studentProfile);

  const mode = getTutorMode(session.mode);
  const recent = getRecentMessages(session.messages);

  const systemPrompt = buildPersonalizedSystemPrompt(
    personalization,
    mode.systemInstructions(),
    studentContextBlock
  );

  const provider = await getProvider();

  const messages = [
    ...recent.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: input.userMessage.slice(0, TUTOR_LIMITS.messageMax) },
  ];

  let fullResponse = "";

  for await (const delta of provider.chat(messages, { system: systemPrompt })) {
    fullResponse += delta;
    yield delta;
  }

  // After stream completes, persist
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

  await supabase
    .from("tutor_sessions")
    .update({
      title: nextTitle,
      messages: updatedMessages,
      misconceptions: updatedMisconceptions,
    })
    .eq("id", session.id);
}

export async function aiTutorChat(input: {
  sessionId: string;
  userMessage: string;
}): Promise<{
  fullResponse: string;
  payload: TutorCompletePayload;
  updatedSession: TutorSession;
}> {
  let fullResponse = "";
  for await (const delta of aiTutorChatStream(input)) {
    fullResponse += delta;
  }

  const session = await getSession(input.sessionId);
  if (!session) {
    throw new Error("Session not found");
  }

  const lastMessage = session.messages[session.messages.length - 1];

  const payload: TutorCompletePayload = {
    message: lastMessage,
    misconceptions: session.misconceptions.slice(-1),
    title: session.title,
  };

  return { fullResponse, payload, updatedSession: session };
}
