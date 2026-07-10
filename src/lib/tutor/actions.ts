import "server-only";

import { AI_ACTIONS, type AiActionMeta, type AiActionCategory } from "@/lib/ai/actions";
import { isActionEnabled } from "@/lib/ai/actions";
import { aiTutorChatStream } from "@/lib/tutor/engine";

export const AI_TUTOR_ACTION_ID = "ai_tutor";

export const AI_TUTOR_ACTION_META: AiActionMeta = {
  id: AI_TUTOR_ACTION_ID,
  title: "AI Tutor",
  description:
    "Document-grounded conversational tutor with 4 teaching modes, misconception tracking, and adaptive personalization.",
  category: "interaction" as AiActionCategory,
  version: 1,
  cacheable: true,
  featureFlag: "AI_TUTOR",
  enabled: true,
};

let registered = false;

export function registerAiTutorAction(): void {
  if (registered) return;
  if (!isActionEnabled(AI_TUTOR_ACTION_ID)) return;
  registered = true;
}

export function assertAiTutorRegistered(): void {
  registerAiTutorAction();
}

export { aiTutorChatStream };

export const _internal = {
  AI_ACTIONS,
};
