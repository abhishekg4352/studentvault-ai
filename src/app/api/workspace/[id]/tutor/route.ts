import { z } from "zod";

import { createRoute, invalidInput, notFound, RATE_LIMITS, upstreamFailure } from "@/lib/api";
import { chatMessagesSchema, uuidParams } from "@/lib/api/schemas";
import { ACTIVE_TUTOR_MODES } from "@/lib/tutor/constants";
import {
  aiTutorChatStream,
  createSession,
  getSession,
  listSessionsForDocument,
} from "@/lib/tutor/engine";
import { logError } from "@/lib/logger";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { jsonOk, sseEncode, SSE_HEADERS } from "@/lib/response";
import type { ChatChunk } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const tutorModeSchema = z.enum(
  ACTIVE_TUTOR_MODES as unknown as [string, ...string[]]
);

/**
 * This endpoint multiplexes three operations, distinguished by the body:
 *   { createNew: true, mode }        -> create a session
 *   { createNew: false }             -> list sessions for the document
 *   { sessionId, messages }          -> stream a reply
 */
const bodySchema = z.object({
  createNew: z.boolean().optional(),
  mode: tutorModeSchema.optional(),
  sessionId: z.string().uuid().optional(),
  messages: chatMessagesSchema.optional(),
});

export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, params, body }) => {
    await assertOwnedDocument(params.id, userId);

    // --- create ---------------------------------------------------------
    if (body.createNew === true) {
      if (!body.mode) throw invalidInput("mode is required when creating a session");

      const session = await createSession({
        documentId: params.id,
        mode: body.mode as (typeof ACTIVE_TUTOR_MODES)[number],
      });

      if (!session) {
        logError("tutor:create", new Error("createSession returned null"));
        throw upstreamFailure("Could not start a tutor session. Please try again.");
      }

      return jsonOk({ session }, { status: 201 });
    }

    // --- list -----------------------------------------------------------
    if (!body.sessionId && !body.messages) {
      const sessions = await listSessionsForDocument(params.id);
      return jsonOk({ sessions }, { meta: { total: sessions.length } });
    }

    // --- stream a reply -------------------------------------------------
    if (!body.sessionId) throw invalidInput("sessionId is required");
    if (!body.messages?.length) throw invalidInput("messages is required");

    const session = await getSession(body.sessionId);
    // Missing and not-owned collapse to 404 so session ids stay
    // non-enumerable.
    if (!session || session.userId !== userId) throw notFound("Session not found");
    if (session.documentId !== params.id) {
      throw invalidInput("Session does not belong to this document");
    }

    const last = body.messages[body.messages.length - 1];
    if (last.role !== "user") {
      throw invalidInput("the last message must be from the user");
    }

    const sessionId = body.sessionId;
    const userMessage = last.content;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const enc = new TextEncoder();
        const send = (c: ChatChunk) => controller.enqueue(enc.encode(sseEncode(c)));

        try {
          for await (const delta of aiTutorChatStream({ sessionId, userMessage })) {
            send({ type: "delta", content: delta });
          }
          send({ type: "done" });
        } catch (err) {
          logError("tutor:stream", err);
          send({ type: "error", error: "The tutor could not respond. Please try again." });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  },
});
