import { z } from "zod";

import { createRoute, notFound, RATE_LIMITS } from "@/lib/api";
import { PRODUCT_LIMITS } from "@/config/product-limits";
import { updateSession, deleteSession } from "@/lib/workspace/sessions";
import { jsonOk } from "@/lib/response";
import type { Json } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({ sessionId: z.string().uuid() });

const patchSchema = z
  .object({
    title: z.string().optional(),
    documentIds: z
      .array(z.string().uuid())
      .max(PRODUCT_LIMITS.multiDocumentChat.maxDocuments)
      .optional(),
    activeDocumentId: z.string().uuid().optional(),
    settings: z.unknown().optional(),
  })
  .refine((b) => Object.keys(b).length > 0, {
    message: "at least one field must be provided",
  });

/** PATCH /api/workspace/sessions/[sessionId] */
export const PATCH = createRoute({
  params: paramsSchema,
  body: patchSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    const session = await updateSession(userId, params.sessionId, {
      title: body.title,
      documentIds: body.documentIds,
      activeDocumentId: body.activeDocumentId,
      settings: body.settings as Json | undefined,
    });

    if (!session) throw notFound("Session not found");
    return jsonOk({ session });
  },
});

/** DELETE /api/workspace/sessions/[sessionId] */
export const DELETE = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    // deleteSession scopes by owner and reports whether a row was removed, so
    // the previous existence pre-check was a redundant round trip.
    const ok = await deleteSession(userId, params.sessionId);
    if (!ok) throw notFound("Session not found");
    return jsonOk({ deleted: true });
  },
});
