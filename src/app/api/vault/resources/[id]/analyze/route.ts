import { createRoute, RATE_LIMITS, unprocessable } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { jsonOk } from "@/lib/response";
import { analyzeResource } from "@/lib/library/analyze";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * POST /api/vault/resources/[id]/analyze — run AI analysis over a resource.
 *
 * analyzeResource scopes its own lookup to the caller, so ownership is enforced
 * inside the domain layer rather than here.
 */
export const POST = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, params }) => {
    const result = await analyzeResource(userId, params.id);

    if (!result.ok) {
      // analyzeResource reports its own user-facing reason (unreadable file,
      // unsupported type); it never surfaces provider internals.
      throw unprocessable(result.error ?? "Analysis failed");
    }

    return jsonOk({ status: result.status ?? "done" });
  },
});
