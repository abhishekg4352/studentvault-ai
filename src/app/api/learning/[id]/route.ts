import { z } from "zod";

import { createRoute, RATE_LIMITS, notFound, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { buildLearningHub, getCachedLearningHub } from "@/lib/learning/engine";
import { logError } from "@/lib/logger";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { jsonOk } from "@/lib/response";
import type { LearningHubResult } from "@/lib/learning/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const bodySchema = z.object({
  regenerate: z.boolean().default(false),
});

/**
 * POST /api/learning/[id] — build (or regenerate) the learning hub.
 *
 * Runs a model completion over the document, so it carries the AI limit.
 */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, params, body }) => {
    const document = await assertOwnedDocument(params.id, userId);

    try {
      const data: LearningHubResult = await buildLearningHub({
        document,
        options: { regenerate: body.regenerate },
      });
      return jsonOk(data);
    } catch (err) {
      logError("learning:build", err);
      throw upstreamFailure("Could not build the learning hub. Please try again.");
    }
  },
});

/**
 * GET /api/learning/[id] — return the cached hub only.
 *
 * Never generates, so this is a cheap read on the standard limit.
 */
export const GET = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const document = await assertOwnedDocument(params.id, userId);

    const cached = await getCachedLearningHub(document);
    if (!cached) throw notFound("Learning Hub not generated yet");

    return jsonOk(cached);
  },
});
