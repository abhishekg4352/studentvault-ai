import { z } from "zod";

import { createRoute, notFound, RATE_LIMITS } from "@/lib/api";
import { ACTIVE_TUTOR_MODES, TUTOR_LIMITS } from "@/lib/tutor/constants";
import { deleteSession, getSession, patchSession } from "@/lib/tutor/engine";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
});

const patchSchema = z
  .object({
    // Mirrors the tutor_sessions_title_length CHECK constraint, so an
    // over-long title fails validation rather than the database.
    title: z.string().min(1).max(TUTOR_LIMITS.titleMax).optional(),
    mode: z
      .enum(ACTIVE_TUTOR_MODES as unknown as [string, ...string[]])
      .optional(),
    resolveMisconceptionId: z.string().optional(),
  })
  .refine((b) => Object.keys(b).length > 0, {
    message: "at least one field must be provided",
  });

/**
 * Session ownership is enforced by RLS in the tutor session store — another
 * user's session does not resolve — and the explicit userId comparison below
 * keeps that requirement visible rather than implied.
 */

/** GET /api/workspace/[id]/tutor/[sessionId] */
export const GET = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const session = await getSession(params.sessionId);
    if (!session || session.userId !== userId) throw notFound("Session not found");
    return jsonOk({ session });
  },
});

/** PATCH /api/workspace/[id]/tutor/[sessionId] — title, mode, or resolve a misconception. */
export const PATCH = createRoute({
  params: paramsSchema,
  body: patchSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    const existing = await getSession(params.sessionId);
    if (!existing || existing.userId !== userId) throw notFound("Session not found");

    const session = await patchSession(params.sessionId, {
      title: body.title,
      mode: body.mode as (typeof ACTIVE_TUTOR_MODES)[number] | undefined,
      resolveMisconceptionId: body.resolveMisconceptionId,
    });

    if (!session) throw notFound("Session not found");
    return jsonOk({ session });
  },
});

/** DELETE /api/workspace/[id]/tutor/[sessionId] */
export const DELETE = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const existing = await getSession(params.sessionId);
    if (!existing || existing.userId !== userId) throw notFound("Session not found");

    const ok = await deleteSession(params.sessionId);
    if (!ok) throw notFound("Session not found");

    return jsonOk({ deleted: true });
  },
});
