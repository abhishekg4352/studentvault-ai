import "server-only";

import type { WorkspaceDocument } from "@/types/workspace";

export interface DocumentMetrics {
  charCount: number;
  wordCount: number;
  sentenceCount: number;
  uniqueWordRatio: number;
  longWordRatio: number;
  formulaDensity: number;
  conceptDensity: number;
  estimatedTopics: number;
}

const FORMULA_PATTERN = /[=<>±√∑∫∂∏→∞≈≠≤≥]|\b[a-zA-Z]\d|[A-Z][a-z]?\d?[\^_\d]*/g;
const SENTENCE_SPLIT = /[.!?]+\s+/g;

export function computeDocumentMetrics(doc: WorkspaceDocument): DocumentMetrics {
  const text = doc.extractedText || "";

  const charCount = text.length;
  const wordMatches = text.toLowerCase().match(/[a-zA-Z][a-zA-Z'-]+/g) ?? [];
  const wordCount = wordMatches.length;
  const sentences = text.split(SENTENCE_SPLIT).filter((s) => s.trim().length > 0);
  const sentenceCount = Math.max(sentences.length, 1);

  const uniqueWords = new Set(wordMatches);
  const uniqueWordRatio = wordCount > 0 ? uniqueWords.size / wordCount : 0;

  const longWords = wordMatches.filter((w) => w.length >= 7).length;
  const longWordRatio = wordCount > 0 ? longWords / wordCount : 0;

  const formulaHits = text.match(FORMULA_PATTERN) ?? [];
  const formulaDensity = formulaHits.length / Math.max(sentenceCount / 50, 1);

  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const headingLike = lines.filter(
    (l) =>
      /^\s*(chapter|section|unit|module|\d+(\.\d+)*)\b/i.test(l) ||
      (l.length < 80 && /^[A-Z0-9]/.test(l) && !/[.!?]$/.test(l))
  );
  const conceptDensity = headingLike.length / Math.max(sentenceCount / 50, 1);
  const estimatedTopics = Math.max(headingLike.length, Math.round(wordCount / 800));

  return {
    charCount,
    wordCount,
    sentenceCount,
    uniqueWordRatio,
    longWordRatio,
    formulaDensity,
    conceptDensity,
    estimatedTopics,
  };
}

export function metricsToScore(metrics: DocumentMetrics): {
  difficultyScore: number;
  studyReadinessScore: number;
} {
  const lengthFactor = Math.min(metrics.wordCount / 6000, 1);
  const complexityFactor =
    0.5 * metrics.longWordRatio + 0.3 * metrics.uniqueWordRatio + 0.2 * lengthFactor;
  const formulaFactor = Math.min(metrics.formulaDensity / 4, 1);

  const rawDifficulty =
    0.55 * complexityFactor + 0.25 * formulaFactor + 0.2 * lengthFactor;
  const difficultyScore = Math.round(Math.min(Math.max(rawDifficulty * 100, 0), 100));

  const readinessBase = 1 - 0.55 * lengthFactor - 0.3 * complexityFactor;
  const readiness = Math.round(
    Math.min(Math.max(readinessBase * 100 + 25, 30), 95)
  );

  return { difficultyScore, studyReadinessScore: readiness };
}
