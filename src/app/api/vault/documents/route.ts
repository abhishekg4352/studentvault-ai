import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { logError } from "@/lib/logger";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/vault/documents
 *
 * Lightweight document list for the multi-document picker. Selects only the
 * fields the picker needs rather than `*` — these rows are fetched on every
 * picker open.
 */
export const GET = createRoute({
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ supabase, userId }) => {
    const { data, error } = await supabase
      .from("documents")
      .select("id, title, type, course, mime_type, created_at")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      logError("vault/documents:list", error);
      throw upstreamFailure("Could not load your documents. Please try again.");
    }

    const documents = data ?? [];
    return jsonOk({ documents }, { meta: { total: documents.length } });
  },
});
