import { z } from "zod";

import { createRoute, forbidden, RATE_LIMITS } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { isFeatureEnabled } from "@/lib/features";
import { logError } from "@/lib/logger";
import { scoreAttempt } from "@/lib/quiz/scoring";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { jsonOk } from "@/lib/response";
import type { QuizAttempt, QuizPayload, QuizResult } from "@/lib/quiz/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * The attempt and payload are scored by pure logic in scoreAttempt, which
 * validates their internal consistency, so the schema only checks that both
 * objects are present rather than re-describing the quiz structure here.
 */
const bodySchema = z.object({
  attempt: z.object({}).passthrough(),
  payload: z.object({}).passthrough(),
});

/** POST /api/quiz/[id]/results — score an attempt and persist the result. */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId, params, body }) => {
    if (!isFeatureEnabled("QUIZ")) throw forbidden("Quiz feature is disabled");

    await assertOwnedDocument(params.id, userId);

    const result: QuizResult = scoreAttempt(
      body.payload as unknown as QuizPayload,
      body.attempt as unknown as QuizAttempt
    );

    const attempt = body.attempt as unknown as QuizAttempt;

    const { error: saveError } = await supabase.from("workspace_outputs").upsert(
      {
        document_id: params.id,
        user_id: userId,
        action: "quiz_results",
        content: {
          data: result,
          attempt,
          completedAt: attempt.completedAt,
        } as never,
        provider: process.env.AI_PROVIDER ?? "ollama",
        model: process.env.OLLAMA_MODEL ?? "llama3.1:8b",
        updated_at: new Date().toISOString(),
      },
      // Must match workspace_outputs_document_action_unique exactly. The
      // previous target omitted user_id and therefore matched no constraint,
      // so every upsert failed.
      { onConflict: "document_id,user_id,action" }
    );

    // Persisting is best-effort: the student has finished the quiz and must
    // see their score even if the write fails. The failure is logged rather
    // than swallowed silently.
    if (saveError) logError("quiz/results:save", saveError);

    return jsonOk(result);
  },
});
