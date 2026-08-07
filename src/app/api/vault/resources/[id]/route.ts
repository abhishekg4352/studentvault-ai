import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { assertResourceOwner } from "@/lib/library/access";
import { updateResource, deleteResource } from "@/lib/library/resources";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z
  .object({
    title: z.string().trim().optional(),
    description: z.string().trim().optional(),
    shareScope: z
      .enum(["private", "friends", "public", "class", "university"])
      .optional(),
    difficulty: z.string().optional(),
    isPinned: z.boolean().optional(),
    isArchived: z.boolean().optional(),
    isCompleted: z.boolean().optional(),
    language: z.string().optional(),
  })
  .refine((b) => Object.keys(b).length > 0, {
    message: "at least one field must be provided",
  });

/**
 * PATCH /api/vault/resources/[id]
 *
 * Only the owner may modify a resource — a shared resource can be read and
 * bookmarked, but not edited.
 */
export const PATCH = createRoute({
  params: uuidParams,
  body: patchSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    await assertResourceOwner(userId, params.id);

    const ok = await updateResource(userId, params.id, body);
    if (!ok) {
      logError("vault/resource:update", new Error("updateResource failed"));
      throw upstreamFailure("Could not update the resource. Please try again.");
    }

    return jsonOk({ updated: true });
  },
});

/** DELETE /api/vault/resources/[id] */
export const DELETE = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    await assertResourceOwner(userId, params.id);

    const ok = await deleteResource(userId, params.id);
    if (!ok) {
      logError("vault/resource:delete", new Error("deleteResource failed"));
      throw upstreamFailure("Could not delete the resource. Please try again.");
    }

    return jsonOk({ deleted: true });
  },
});
