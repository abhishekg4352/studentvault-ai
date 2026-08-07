import { createRoute, RATE_LIMITS } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { assertResourceAccess } from "@/lib/library/access";
import { recordView, markOpened } from "@/lib/library/activity";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** POST /api/vault/resources/[id]/view — record that the resource was opened. */
export const POST = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    await assertResourceAccess(userId, params.id);

    // Independent writes; running them in parallel halves the latency of what
    // is a fire-and-forget call from the client's point of view.
    await Promise.all([
      recordView(userId, params.id),
      markOpened(userId, params.id),
    ]);

    return jsonOk({ ok: true });
  },
});
