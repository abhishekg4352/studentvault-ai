import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { assertResourceAccess } from "@/lib/library/access";
import { updateReadingProgress } from "@/lib/library/activity";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Bounds and rounding move into the schema. The previous hand-rolled version
 * clamped silently; zod rejects out-of-range values instead, so a client
 * sending nonsense finds out rather than having it quietly corrected.
 */
const bodySchema = z.object({
  pagesRead: z.number().int().nonnegative().optional(),
  timeSpentSeconds: z.number().int().nonnegative().optional(),
  completionPercentage: z.number().min(0).max(100).optional(),
});

/** POST /api/vault/resources/[id]/progress */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    await assertResourceAccess(userId, params.id);

    const ok = await updateReadingProgress(userId, params.id, body);
    if (!ok) {
      logError("vault/progress", new Error("updateReadingProgress failed"));
      throw upstreamFailure("Could not save progress. Please try again.");
    }

    return jsonOk({
      saved: true,
      completionPercentage: body.completionPercentage ?? null,
    });
  },
});
