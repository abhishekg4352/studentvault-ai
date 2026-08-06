import { z } from "zod";

import { createRoute, notFound, RATE_LIMITS } from "@/lib/api";
import { updateNote, deleteNote } from "@/lib/workspace/notes";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  noteId: z.string().uuid(),
});

// Shape and type only — see the notes collection route on length limits.
const patchSchema = z
  .object({
    title: z.string().optional(),
    content: z.string().optional(),
    kind: z.enum(["personal", "ai", "pinned", "markdown"]).optional(),
    color: z.string().nullable().optional(),
  })
  // An empty PATCH is almost always a client bug; rejecting it surfaces that
  // instead of silently performing a no-op write.
  .refine((b) => Object.keys(b).length > 0, {
    message: "at least one field must be provided",
  });

/** PATCH /api/workspace/[id]/notes/[noteId] */
export const PATCH = createRoute({
  params: paramsSchema,
  body: patchSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    // updateNote scopes by userId, so another user's note is simply not found.
    const note = await updateNote(userId, params.noteId, body);
    if (!note) throw notFound("Note not found");
    return jsonOk({ note });
  },
});

/** DELETE /api/workspace/[id]/notes/[noteId] */
export const DELETE = createRoute({
  params: paramsSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    const ok = await deleteNote(userId, params.noteId);
    if (!ok) throw notFound("Note not found");
    return jsonOk({ deleted: true });
  },
});
