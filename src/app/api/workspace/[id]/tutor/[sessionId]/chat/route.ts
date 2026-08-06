import { z } from "zod";

import { createRoute, RATE_LIMITS } from "@/lib/api";
import { MAX_MESSAGE_CONTENT } from "@/lib/tutor/constants";
import { aiTutorChatStream } from "@/lib/tutor/engine";
import { logError } from "@/lib/logger";
import { SSE_HEADERS } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().uuid(),
  sessionId: z.string().uuid(),
});

const bodySchema = z.object({
  content: z.string().trim().min(1).max(MAX_MESSAGE_CONTENT),
});

/**
 * POST /api/workspace/[id]/tutor/[sessionId]/chat — stream a tutor reply (SSE).
 *
 * Session ownership is enforced by RLS inside the tutor session store: a
 * session belonging to another user simply does not resolve, and the stream
 * raises "Session not found".
 */
export const POST = createRoute({
  params: paramsSchema,
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ params, body }) => {
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of aiTutorChatStream({
            sessionId: params.sessionId,
            userMessage: body.content,
          })) {
            controller.enqueue(encoder.encode(chunk));
          }
        } catch (err) {
          // Streaming has already begun, so the status code is sent and the
          // failure cannot become one. Log the cause and close cleanly rather
          // than calling controller.error(), which would surface the raw
          // message to the client.
          logError("tutor/chat:stream", err);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: "error",
                error: "The tutor could not respond. Please try again.",
              })}\n\n`
            )
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  },
});
