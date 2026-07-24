import "server-only";

import { generateId } from "@/lib/utils";

import {
  CONFIDENCE_THRESHOLDS,
  type ConfidenceLevel,
} from "@/lib/tutor/constants";
import type {
  Misconception,
  PersonalizationContext,
} from "@/lib/tutor/types";

export interface MessageExchange {
  userMessage: string;
  assistantMessage: string;
}

export function countTermHits(text: string, terms: string[]): number {
  if (terms.length === 0) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const t of terms) {
    if (t && lower.includes(t.toLowerCase())) hits++;
  }
  return hits;
}

export function detectGroundedConfidence(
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

export function detectExtendedConfidence(
  response: string,
  docTerms: string[]
): ConfidenceLevel {
  return detectGroundedConfidence(response, docTerms);
}

export function detectSocraticMisconception(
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

export function detectPracticeMisconception(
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

export function detectDoubtMisconception(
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

export function buildContextualFollowUps(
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
