import { z } from "zod";

import { createRoute, notFound, RATE_LIMITS } from "@/lib/api";
import { deleteAnnotation } from "@/lib/workspace/annotations";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  annotationId: z.string().uuid(),
});

/** DELETE /api/workspace/[id]/annotations/[annotationId] */
export const DELETE = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    // deleteAnnotation scopes by owner, so another user's annotation is not
    // found rather than forbidden.
    const ok = await deleteAnnotation(userId, params.annotationId);
    if (!ok) throw notFound("Annotation not found");
    return jsonOk({ deleted: true });
  },
});
