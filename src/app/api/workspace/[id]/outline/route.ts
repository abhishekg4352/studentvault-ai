import { z } from "zod";

import { createRoute, RATE_LIMITS } from "@/lib/api";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { buildDocumentOutline } from "@/lib/workspace/outline";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({ id: z.string().uuid() });

/**
 * GET /api/workspace/[id]/outline
 *
 * Pure parsing of the document's own text — no provider call, so the standard
 * limit applies.
 */
export const GET = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const doc = await assertOwnedDocument(params.id, userId);
    return jsonOk(buildDocumentOutline(doc));
  },
});
