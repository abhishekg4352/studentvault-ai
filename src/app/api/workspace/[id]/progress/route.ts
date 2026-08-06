import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { logError } from "@/lib/logger";
import { getProgress, upsertProgress } from "@/lib/workspace/progress";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Every field is optional — progress is reported incrementally as the student
 * reads. The schema replaces a wall of `typeof x === "number" ? x : undefined`
 * checks, and now also rejects negatives and out-of-range scores, which the
 * manual version silently accepted.
 */
const progressSchema = z.object({
  pagesRead: z.number().int().nonnegative().optional(),
  timeSpentSeconds: z.number().int().nonnegative().optional(),
  topicsCompleted: z.array(z.string()).optional(),
  quizBestScore: z.number().min(0).max(100).optional(),
  flashcardsCompleted: z.number().int().nonnegative().optional(),
  confidenceScore: z.number().min(0).max(100).optional(),
  readingSpeedWpm: z.number().nonnegative().optional(),
  lastPosition: z.number().nonnegative().optional(),
});

/** GET /api/workspace/[id]/progress */
export const GET = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const progress = await getProgress(userId, params.id);
    return jsonOk({ progress });
  },
});

/** POST /api/workspace/[id]/progress */
export const POST = createRoute({
  params: uuidParams,
  body: progressSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    const progress = await upsertProgress(userId, params.id, body);

    if (!progress) {
      logError("workspace/progress:upsert", new Error("upsertProgress returned null"));
      throw upstreamFailure("Could not save progress. Please try again.");
    }

    return jsonOk({ progress });
  },
});
