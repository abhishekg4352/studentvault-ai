import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { PRODUCT_LIMITS } from "@/config/product-limits";
import { logError } from "@/lib/logger";
import { listSessions, createSession } from "@/lib/workspace/sessions";
import { jsonOk } from "@/lib/response";
import type { Json } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().optional(),
  // A session's document set feeds multi-document chat, so it shares that
  // ceiling rather than introducing a second, inconsistent one.
  documentIds: z
    .array(z.string().uuid())
    .max(PRODUCT_LIMITS.multiDocumentChat.maxDocuments)
    .optional(),
  activeDocumentId: z.string().uuid().optional(),
  settings: z.unknown().optional(),
});

/** GET /api/workspace/sessions — the caller's sessions. */
export const GET = createRoute({
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId }) => {
    const sessions = await listSessions(userId);
    return jsonOk({ sessions }, { meta: { total: sessions.length } });
  },
});

/** POST /api/workspace/sessions */
export const POST = createRoute({
  body: createSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, body }) => {
    const session = await createSession(userId, {
      title: body.title,
      documentIds: body.documentIds,
      activeDocumentId: body.activeDocumentId,
      settings: body.settings as Json | undefined,
    });

    if (!session) {
      logError("workspace/sessions:create", new Error("createSession returned null"));
      throw upstreamFailure("Could not create the session. Please try again.");
    }

    return jsonOk({ session }, { status: 201 });
  },
});
