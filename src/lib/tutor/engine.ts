import "server-only";

import {
  ACTIVE_TUTOR_MODES,
  TUTOR_MODE_IDS,
  TUTOR_VERSION,
} from "@/lib/tutor/constants";

export {
  listSessionsForDocument,
  getSession,
  createSession,
  deleteSession,
  patchSession,
  loadLearningHubSummary,
} from "@/lib/tutor/session-store";

export {
  aiTutorChatStream,
  aiTutorChat,
} from "@/lib/tutor/chat";

export const TUTOR_ENGINE_META = {
  version: TUTOR_VERSION,
  supportedModes: ACTIVE_TUTOR_MODES,
  defaultMode: TUTOR_MODE_IDS.EXPLAIN,
} as const;

export type { PersonalizationContext } from "@/lib/tutor/types";
