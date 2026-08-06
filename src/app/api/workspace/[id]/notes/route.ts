import { z } from "zod";

import { createRoute, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { uuidParams } from "@/lib/api/schemas";
import { logError } from "@/lib/logger";
import { listNotes, createNote } from "@/lib/workspace/notes";
import { jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Shape and type only. workspace_notes has no length constraints in the
// schema, and adding one here would be a product decision rather than an
// engineering one — tracked separately.
const createSchema = z.object({
  title: z.string().optional(),
  content: z.string().default(""),
  kind: z.enum(["personal", "ai", "pinned", "markdown"]).optional(),
  color: z.string().nullable().default(null),
});

/** GET /api/workspace/[id]/notes — the caller's notes on this document. */
export const GET = createRoute({
  params: uuidParams,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params }) => {
    // listNotes scopes by userId, so a foreign document simply yields none.
    const notes = await listNotes(userId, params.id);
    return jsonOk({ notes }, { meta: { total: notes.length } });
  },
});

/** POST /api/workspace/[id]/notes — create a note. */
export const POST = createRoute({
  params: uuidParams,
  body: createSchema,
  rateLimit: RATE_LIMITS.standard,
  handler: async ({ userId, params, body }) => {
    const note = await createNote(userId, params.id, body);

    if (!note) {
      logError("workspace/notes:create", new Error("createNote returned null"));
      throw upstreamFailure("Could not save the note. Please try again.");
    }

    return jsonOk({ note }, { status: 201 });
  },
});
