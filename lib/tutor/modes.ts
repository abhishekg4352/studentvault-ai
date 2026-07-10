import "server-only";

import {
  CONFIDENCE_THRESHOLDS,
  PERSONALIZATION_BUDGET,
  TUTOR_MODE_IDS,
  type ConfidenceLevel,
  type TutorModeId,
} from "@/lib/tutor/constants";
import type {
  Misconception,
  PersonalizationContext,
  TutorMessage,
} from "@/lib/tutor/types";

export interface MessageExchange {
  userMessage: string;
  assistantMessage: string;
}

export interface TutorMode {
  id: TutorModeId;
  label: string;
  systemInstructions: () => string;
  detectConfidence: (
    response: string,
    docTerms: string[]
  ) => ConfidenceLevel;
  detectMisconception: (
    exchange: MessageExchange,
    ctx: PersonalizationContext
  ) => Misconception | null;
  generateFollowUps: (
    lastResponse: string,
    ctx: PersonalizationContext
  ) => string[];
  enabled: boolean;
}

function generateId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function countTermHits(text: string, terms: string[]): number {
  if (terms.length === 0) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const t of terms) {
    if (t && lower.includes(t.toLowerCase())) hits++;
  }
  return hits;
}

function detectGroundedConfidence(
  response: string,
  docTerms: string[]
): ConfidenceLevel {
  if (docTerms.length < CONFIDENCE_THRESHOLDS.minDocTermsForFullScoring) {
    return response.length > CONFIDENCE_THRESHOLDS.longResponseChars
      ? "extended"
      : "grounded";
  }

  const hits = countTermHits(response, docTerms);
  const ratio = hits / docTerms.length;

  if (ratio >= CONFIDENCE_THRESHOLDS.groundedMinRatio) return "grounded";
  if (ratio >= CONFIDENCE_THRESHOLDS.extendedMinRatio) return "extended";
  return "uncertain";
}

function detectExtendedConfidence(
  response: string,
  docTerms: string[]
): ConfidenceLevel {
  return detectGroundedConfidence(response, docTerms);
}

function detectSocraticMisconception(
  exchange: MessageExchange,
  ctx: PersonalizationContext
): Misconception | null {
  const correctionPattern =
    /(actually|no,?\s*that's\s*wrong|i\s*meant|i\s*think\s*it's|i\s*don't\s*think|that'?s\s*not\s*right)/i;
  if (!correctionPattern.test(exchange.userMessage)) return null;

  const topic = ctx.weakTopics[0] ?? "general";
  return {
    id: generateId(),
    topic,
    misconception: exchange.userMessage,
    correction: exchange.assistantMessage,
    resolved: false,
    createdAt: new Date().toISOString(),
  };
}

function detectPracticeMisconception(
  exchange: MessageExchange,
  ctx: PersonalizationContext
): Misconception | null {
  const explicitErrorPattern =
    /\b(wrong|incorrect|not\s*quite|actually|i'?m\s*afraid|that'?s\s*not\s*correct)/i;
  if (!explicitErrorPattern.test(exchange.assistantMessage)) return null;

  const topic = ctx.weakTopics[0] ?? "general";
  return {
    id: generateId(),
    topic,
    misconception: exchange.userMessage,
    correction: exchange.assistantMessage,
    resolved: false,
    createdAt: new Date().toISOString(),
  };
}

function detectDoubtMisconception(
  exchange: MessageExchange,
  ctx: PersonalizationContext
): Misconception | null {
  const doubtTopicPattern =
    /\b(confused|don'?t\s*understand|i\s*thought|why\s*is\s*it|how\s*can)/i;
  if (!doubtTopicPattern.test(exchange.userMessage)) return null;

  const topic = ctx.weakTopics[0] ?? "general";
  return {
    id: generateId(),
    topic,
    misconception: exchange.userMessage,
    correction: exchange.assistantMessage,
    resolved: false,
    createdAt: new Date().toISOString(),
  };
}

function buildContextualFollowUps(
  lastResponse: string,
  ctx: PersonalizationContext,
  defaults: string[]
): string[] {
  const lower = lastResponse.toLowerCase();
  const out: string[] = [];

  const weak = ctx.weakTopics[0];
  if (weak && lower.includes(weak.toLowerCase())) {
    out.push(`Quiz me on ${weak}`);
  }
  if (lower.includes("example")) {
    out.push("Give another example");
  }
  if (lower.includes("formula") || lower.includes("equation")) {
    out.push("Show a worked example");
  }

  for (const d of defaults) {
    if (out.length >= 3) break;
    if (!out.includes(d)) out.push(d);
  }

  return out.slice(0, 3);
}

const explainMode: TutorMode = {
  id: TUTOR_MODE_IDS.EXPLAIN,
  label: "Explain",
  enabled: true,
  systemInstructions: () =>
    `MODE: Explain
- Explain concepts clearly and thoroughly.
- Use analogies when helpful, but prefer examples drawn from the document.
- Break complex ideas into 2–4 short paragraphs.
- After explaining, briefly recap the key takeaway in one sentence.
- WHY THIS MATTERS: If the document itself signals that a concept is important (e.g., "this is frequently tested", "students often confuse X with Y"), mention it. Do not project exam importance beyond what the document supports.`,
  detectConfidence: detectGroundedConfidence,
  detectMisconception: () => null,
  generateFollowUps: (last, ctx) =>
    buildContextualFollowUps(last, ctx, [
      "Explain differently",
      "Give an example",
      "Quiz me on this",
    ]),
};

const socraticMode: TutorMode = {
  id: TUTOR_MODE_IDS.SOCRATIC,
  label: "Socratic",
  enabled: true,
  systemInstructions: () =>
    `MODE: Socratic
- NEVER give the answer directly. Guide the student through questions.
- Ask ONE focused question at a time.
- If the student is clearly stuck or repeats the same wrong answer, offer a smaller hint question — not the answer.
- Praise specific reasoning ("Good — you noticed that X").
- Keep responses short: a single question plus 1–2 sentences of context.`,
  detectConfidence: detectExtendedConfidence,
  detectMisconception: detectSocraticMisconception,
  generateFollowUps: (last, ctx) =>
    buildContextualFollowUps(last, ctx, [
      "Hint please",
      "I'm stuck",
      "Show me the answer",
    ]),
};

const practiceMode: TutorMode = {
  id: TUTOR_MODE_IDS.PRACTICE,
  label: "Practice",
  enabled: true,
  systemInstructions: () =>
    `MODE: Practice
- Generate ONE practice question at a time, drawn from the document.
- Wait for the student's answer before evaluating.
- When evaluating, start with "Correct." or "Not quite." then explain.
- After evaluation, offer a short explanation (2–3 sentences).
- EXAM RELEVANCE: Only state "This appears in exam questions about {topic}" if the document itself contains a signal of exam relevance (e.g., "this is a common exam topic", "frequently tested"). Otherwise, do not claim exam relevance.
- Vary difficulty: alternate factual, applied, and analytical questions.`,
  detectConfidence: detectGroundedConfidence,
  detectMisconception: detectPracticeMisconception,
  generateFollowUps: (last, ctx) =>
    buildContextualFollowUps(last, ctx, [
      "Harder question",
      "Different topic",
      "Show solution",
    ]),
};

const doubtMode: TutorMode = {
  id: TUTOR_MODE_IDS.DOUBT,
  label: "Doubt",
  enabled: true,
  systemInstructions: () =>
    `MODE: Doubt
- The student has a specific question or confusion. Address it precisely.
- Quote the document directly when relevant.
- Correct misconceptions explicitly: "Actually, it's X, not Y, because..."
- Keep the response under 4 short paragraphs.
- End with: "Does that clear it up?"`,
  detectConfidence: detectGroundedConfidence,
  detectMisconception: detectDoubtMisconception,
  generateFollowUps: (last, ctx) =>
    buildContextualFollowUps(last, ctx, [
      "I still don't get it",
      "Explain from scratch",
      "Show an example",
    ]),
};

const vivaLiteMode: TutorMode = {
  id: TUTOR_MODE_IDS.VIVA_LITE,
  label: "Viva (Coming Soon)",
  enabled: false,
  systemInstructions: () =>
    `MODE: Viva-lite (disabled)
- This mode is under active development.
- If reached, gently redirect: "Viva mode is coming soon. Try Socratic mode for similar interactive questioning."`,
  detectConfidence: () => "uncertain",
  detectMisconception: () => null,
  generateFollowUps: () => [],
};

export const TUTOR_MODES: Record<TutorModeId, TutorMode> = {
  explain: explainMode,
  socratic: socraticMode,
  practice: practiceMode,
  doubt: doubtMode,
  viva_lite: vivaLiteMode,
};

export function getTutorMode(id: TutorModeId): TutorMode {
  return TUTOR_MODES[id] ?? vivaLiteMode;
}

export function getRecentMessages(
  messages: TutorMessage[],
  limit: number = PERSONALIZATION_BUDGET.maxMessages
): TutorMessage[] {
  if (messages.length <= limit) return messages;
  return messages.slice(-limit);
}
