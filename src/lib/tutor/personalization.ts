import "server-only";

import { PERSONALIZATION_BUDGET } from "@/lib/tutor/constants";
import type { PersonalizationContext } from "@/lib/tutor/types";
import type { WorkspaceDocument } from "@/types/workspace";

export interface LearningHubSummary {
  keyConcepts?: string[];
  definitions?: { term: string; definition: string }[];
  confidenceMap?: { topic: string; confidence: number }[];
  learningPath?: { currentStage?: string };
}

function truncate(text: string, maxChars: number): string {
  if (!text) return "";
  const cleaned = text
    .replace(/\s+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
  if (cleaned.length <= maxChars) return cleaned;
  return cleaned.slice(0, maxChars);
}

function dedupeAndPickWeakest(
  confidenceMap:
    | { topic: string; confidence: number }[]
    | undefined,
  limit: number
): string[] {
  if (!confidenceMap || confidenceMap.length === 0) return [];

  const seen = new Set<string>();
  const unique: { topic: string; confidence: number }[] = [];

  for (const entry of confidenceMap) {
    const key = entry.topic.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(entry);
  }

  return unique
    .sort((a, b) => a.confidence - b.confidence)
    .slice(0, limit)
    .map((c) => c.topic);
}

export function buildPersonalizationContext(
  document: WorkspaceDocument,
  hub: LearningHubSummary | null
): PersonalizationContext {
  const documentContext = truncate(
    document.extractedText || "",
    PERSONALIZATION_BUDGET.maxContextChars
  );

  const keyConcepts = (hub?.keyConcepts ?? [])
    .slice(0, PERSONALIZATION_BUDGET.maxKeyConcepts);

  const definitionTerms = (hub?.definitions ?? [])
    .slice(0, PERSONALIZATION_BUDGET.maxDefinitions)
    .map((d) => d.term);

  const weakTopics = dedupeAndPickWeakest(
    hub?.confidenceMap,
    PERSONALIZATION_BUDGET.maxWeakTopics
  );

  const currentStage = hub?.learningPath?.currentStage ?? "Understand";

  return {
    documentName: document.name,
    documentContext,
    weakTopics,
    currentStage,
    keyConcepts,
    definitionTerms,
  };
}

export function buildPersonalizedSystemPrompt(
  ctx: PersonalizationContext,
  modeInstructions: string,
  studentContextBlock?: string | null
): string {
  const sections: string[] = [];

  if (studentContextBlock) {
    sections.push(studentContextBlock);
  }

  sections.push(
    `You are StudentVault AI Tutor — a personal teacher who knows this student's document deeply.

Your teaching principles:
- Ground every answer in the document below. If the document does not contain the answer, say so honestly.
- Adapt to the student's current stage: ${ctx.currentStage}.
- Reference the student's weak topics with extra care: ${ctx.weakTopics.length > 0 ? ctx.weakTopics.join(", ") : "none identified yet"}.
- Use the Key Concepts and Definitions provided as authoritative anchors.
- Never invent page numbers, citations, or facts outside the document unless the student explicitly asks to go beyond.
- Match the teaching mode instructions exactly.`
  );

  sections.push(
    `--- DOCUMENT: ${ctx.documentName} ---\n${ctx.documentContext}\n--- END DOCUMENT ---`
  );

  if (ctx.keyConcepts.length > 0) {
    sections.push(
      `Key Concepts to anchor explanations on: ${ctx.keyConcepts.join(", ")}`
    );
  }

  if (ctx.definitionTerms.length > 0) {
    sections.push(
      `Important Definitions (use precise language): ${ctx.definitionTerms.join(", ")}`
    );
  }

  sections.push(`--- MODE INSTRUCTIONS ---\n${modeInstructions}`);

  return sections.join("\n\n");
}
