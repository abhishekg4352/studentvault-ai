import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { assertResourceAccess } from "@/lib/library/access";
import { setBookmark } from "@/lib/library/activity";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z.object({
  kind: z.enum(["bookmark", "favorite", "pin", "complete", "archive"]),
  active: z.boolean().default(false),
});

/** POST /api/vault/resources/[id]/bookmark */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    await assertResourceAccess(userId, params.id);

    const ok = await setBookmark(userId, params.id, body.kind, body.active);
    if (!ok) {
      logError("vault/bookmark", new Error("setBookmark failed"));
      throw upstreamFailure("Could not update the bookmark. Please try again.");
    }

    return jsonOk({ kind: body.kind, active: body.active });
  },
});
