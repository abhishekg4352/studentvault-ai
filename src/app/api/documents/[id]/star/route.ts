import { z } from "zod";

import {
  assertDocumentOwner,
  createRoute,
  RATE_LIMITS,
  upstreamFailure,
} from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { logError } from "@/lib/logger";
import { toggleStar } from "@/lib/vault/documents";
import { jsonOk } from "@/lib/response";
import type { OwnedDocument } from "@/types/vault";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Omitting is_starred toggles the current value; supplying it sets that state
// explicitly. The client posts {} and relies on the toggle behaviour.
const bodySchema = z.object({
  is_starred: z.boolean().optional(),
});

/** POST /api/documents/[id]/star */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId, params, body }) => {
    const owned = await assertDocumentOwner<OwnedDocument>(
      supabase,
      params.id,
      userId
    );

    const result = await toggleStar({
      documentId: owned.id,
      userId,
      desiredState: body.is_starred,
    });

    if (!result.ok || typeof result.is_starred !== "boolean") {
      logError("documents:star", new Error(result.error ?? "star failed"));
      throw upstreamFailure("Could not update the star. Please try again.");
    }

    return jsonOk({ is_starred: result.is_starred });
  },
});
