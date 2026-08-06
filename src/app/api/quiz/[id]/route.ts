import { z } from "zod";

import {
  createRoute,
  forbidden,
  RATE_LIMITS,
  upstreamFailure,
} from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { isFeatureEnabled } from "@/lib/features";
import { logError } from "@/lib/logger";
import { generateQuiz } from "@/lib/quiz/engine";
import { QUIZ_DEFAULTS } from "@/lib/quiz/constants";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { jsonOk } from "@/lib/response";
import type { QuizPayload } from "@/lib/quiz/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  regenerate: z.boolean().default(false),
  // Bounded by the same constant the generator uses, so the API cannot be
  // asked for a quiz the engine will not produce.
  questionCount: z
    .number()
    .int()
    .min(1)
    .max(QUIZ_DEFAULTS.questionCountMax)
    .optional(),
  weakTopicBoost: z.boolean().default(true),
});

/**
 * POST /api/quiz/[id] — generate (or regenerate) a quiz for a document.
 *
 * Runs a model completion over the document text, so it carries the AI limit.
 */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, params, body }) => {
    if (!isFeatureEnabled("QUIZ")) {
      throw forbidden("Quiz feature is disabled");
    }

    // 404 rather than 403 for another user's document, so ids stay
    // non-enumerable.
    await assertOwnedDocument(params.id, userId);

    try {
      const data: QuizPayload = await generateQuiz(params.id, {
        regenerate: body.regenerate,
        questionCount: body.questionCount,
        weakTopicBoost: body.weakTopicBoost,
      });
      return jsonOk(data);
    } catch (err) {
      logError("quiz:generate", err);
      throw upstreamFailure("Could not generate the quiz. Please try again.");
    }
  },
});
