import { z } from "zod";

import {
  assertDocumentOwner,
  createRoute,
  invalidInput,
  RATE_LIMITS,
  upstreamFailure,
} from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { logError } from "@/lib/logger";
import { renameDocument, softDeleteDocument } from "@/lib/vault/documents";
import { jsonOk } from "@/lib/response";
import type { OwnedDocument } from "@/types/vault";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const patchSchema = z.object({
  name: z.string().trim().min(1, "name is required"),
});

/** PATCH /api/documents/[id] — rename. */
export const PATCH = createRoute({
  params: uuidParams,
  body: patchSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId, params, body }) => {
    const owned = await assertDocumentOwner<OwnedDocument>(
      supabase,
      params.id,
      userId
    );

    const result = await renameDocument({
      documentId: owned.id,
      userId,
      rawName: body.name,
    });

    if (!result.ok || !result.document) {
      // renameDocument reports its own user-facing reason (name taken,
      // invalid characters); it never surfaces internals.
      throw invalidInput(result.error ?? "Rename failed");
    }

    return jsonOk({ document: result.document });
  },
});

/** DELETE /api/documents/[id] — soft delete. */
export const DELETE = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId, params }) => {
    const owned = await assertDocumentOwner<OwnedDocument>(
      supabase,
      params.id,
      userId
    );

    const result = await softDeleteDocument({
      documentId: owned.id,
      userId,
    });

    if (!result.ok || !result.deleted) {
      logError("documents:delete", new Error(result.error ?? "delete failed"));
      throw upstreamFailure("Could not delete the document. Please try again.");
    }

    return jsonOk({
      deleted: result.deleted,
      storageRemoved: false,
      note: "Soft delete scheduled. Storage and AI cache cleanup runs on schedule.",
    });
  },
});
