import {
  assertDocumentOwner,
  createRoute,
  RATE_LIMITS,
  upstreamFailure,
} from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { logError } from "@/lib/logger";
import { downloadDocument } from "@/lib/vault/documents";
import type { OwnedDocument } from "@/types/vault";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/documents/[id]/download
 *
 * Returns the file itself rather than the JSON envelope, so it is the one
 * migrated route that does not use jsonOk.
 */
export const GET = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId, params }) => {
    const owned = await assertDocumentOwner<OwnedDocument>(
      supabase,
      params.id,
      userId
    );

    const result = await downloadDocument({
      documentId: owned.id,
      userId,
    });

    if (!result.ok || !result.body || !result.filename) {
      logError("documents:download", new Error(result.error ?? "download failed"));
      throw upstreamFailure("Could not download the file. Please try again.");
    }

    // Quotes would terminate the filename parameter early, so strip them.
    const safeName = result.filename.replace(/"/g, "");

    return new Response(result.body, {
      status: 200,
      headers: {
        "Content-Type": result.mimeType || "application/octet-stream",
        "Content-Length": String(result.body.byteLength),
        "Content-Disposition": `attachment; filename="${safeName}"`,
        // The file is private to one user; never let a shared cache hold it.
        "Cache-Control": "private, no-store",
      },
    });
  },
});
