import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { PRODUCT_LIMITS } from "@/config/product-limits";
import { logError } from "@/lib/logger";
import { listAnnotations, createAnnotation } from "@/lib/workspace/annotations";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z
  .object({
    kind: z.enum(["highlight", "bookmark", "note"]).default("highlight"),
    startOffset: z.number().int().nonnegative(),
    endOffset: z.number().int().nonnegative(),
    selectedText: z.string().nullable().default(null),
    note: z.string().max(PRODUCT_LIMITS.annotation.maxCharacters).nullable().default(null),
    color: z.string().nullable().default(null),
  })
  // An inverted or empty range would anchor the annotation to nothing.
  .refine((b) => b.endOffset > b.startOffset, {
    message: "endOffset must be greater than startOffset",
    path: ["endOffset"],
  });

/** GET /api/workspace/[id]/annotations — the caller's annotations. */
export const GET = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const annotations = await listAnnotations(userId, params.id);
    return jsonOk({ annotations }, { meta: { total: annotations.length } });
  },
});

/** POST /api/workspace/[id]/annotations */
export const POST = createRoute({
  params: uuidParams,
  body: createSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    const annotation = await createAnnotation(userId, params.id, body);

    if (!annotation) {
      logError(
        "workspace/annotations:create",
        new Error("createAnnotation returned null")
      );
      throw upstreamFailure("Could not save the annotation. Please try again.");
    }

    return jsonOk({ annotation }, { status: 201 });
  },
});
