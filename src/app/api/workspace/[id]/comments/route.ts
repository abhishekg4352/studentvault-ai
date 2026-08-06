import { z } from "zod";

import { createRoute, notFound, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { PRODUCT_LIMITS } from "@/config/product-limits";
import { logError } from "@/lib/logger";
import { listComments, createComment } from "@/lib/workspace/comments";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const createSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "content is required")
    .max(PRODUCT_LIMITS.comment.maxCharacters),
  sessionId: z.string().uuid().nullable().default(null),
  parentId: z.string().uuid().nullable().default(null),
  anchorText: z.string().nullable().default(null),
});

/**
 * GET /api/workspace/[id]/comments
 *
 * Comments are a shared surface: listComments does not filter by author,
 * because a thread on a shared document is visible to everyone who can see
 * that document. RLS on workspace_comments governs what is returned.
 */
export const GET = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ params }) => {
    const comments = await listComments(params.id);
    return jsonOk({ comments }, { meta: { total: comments.length } });
  },
});

/** POST /api/workspace/[id]/comments */
export const POST = createRoute({
  params: uuidParams,
  body: createSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId, params, body }) => {
    // The insert policy on workspace_comments only checks the author, so it
    // would happily accept a comment against a document the caller cannot see.
    // Accessibility is therefore checked here: owned outright, or a resource
    // shared with them.
    const { data: owned } = await supabase
      .from("documents")
      .select("id")
      .eq("id", params.id)
      .eq("owner_id", userId)
      .maybeSingle();

    const accessible =
      owned ??
      (
        await supabase
          .from("resources")
          .select("id")
          .eq("document_id", params.id)
          .is("deleted_at", null)
          .or("share_scope.in.(public,class,university,friends)")
          .maybeSingle()
      ).data;

    // 404 rather than 403 — a document the caller cannot reach should not be
    // distinguishable from one that does not exist.
    if (!accessible) throw notFound("Document not accessible");

    const comment = await createComment(userId, {
      documentId: params.id,
      sessionId: body.sessionId,
      parentId: body.parentId,
      content: body.content,
      anchorText: body.anchorText,
    });

    if (!comment) {
      logError("workspace/comments:create", new Error("createComment returned null"));
      throw upstreamFailure("Could not post the comment. Please try again.");
    }

    return jsonOk({ comment }, { status: 201 });
  },
});
