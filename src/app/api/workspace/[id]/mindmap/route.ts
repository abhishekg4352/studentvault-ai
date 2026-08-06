import { z } from "zod";

import { createRoute, RATE_LIMITS } from "@/lib/api";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { buildMindMap } from "@/lib/workspace/mindmap";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({ id: z.string().uuid() });

/**
 * GET /api/workspace/[id]/mindmap
 *
 * Builds the map from the document outline plus the cached learning hub — no
 * provider call, so this carries the standard limit rather than the AI one.
 */
export const GET = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const doc = await assertOwnedDocument(params.id, userId);
    return jsonOk(await buildMindMap(doc));
  },
});
