import { z } from "zod";

import { createRoute, notFound, RATE_LIMITS } from "@/lib/api";
import { deleteComment } from "@/lib/workspace/comments";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  commentId: z.string().uuid(),
});

/** DELETE /api/workspace/[id]/comments/[commentId] */
export const DELETE = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    // deleteComment scopes by author, so another user's comment is simply not
    // found rather than forbidden.
    const ok = await deleteComment(userId, params.commentId);
    if (!ok) throw notFound("Comment not found");
    return jsonOk({ deleted: true });
  },
});
