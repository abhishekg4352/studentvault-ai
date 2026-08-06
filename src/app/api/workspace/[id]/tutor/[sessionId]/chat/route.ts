import { NextRequest } from "next/server";

import { MAX_MESSAGE_CONTENT } from "@/lib/tutor/constants";
import { aiTutorChatStream } from "@/lib/tutor/engine";
import { getTutorUserId } from "@/lib/tutor/route-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface TutorChatRouteParams {
  id: string;
  sessionId: string;
}

/** POST /api/workspace/[id]/tutor/[sessionId]/chat — stream a tutor reply (SSE) */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<TutorChatRouteParams> }
): Promise<Response> {
  const { sessionId } = await params;
  if (!sessionId) {
    return new Response(JSON.stringify({ error: "Missing session id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = await getTutorUserId();
  if (!userId) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const body = (rawBody ?? {}) as Record<string, unknown>;
  if (typeof body.content !== "string" || body.content.trim().length === 0) {
    return new Response(
      JSON.stringify({ error: "content must be a non-empty string" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  try {
    const userMessage = body.content.slice(0, MAX_MESSAGE_CONTENT);
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const encoder = new TextEncoder();
        try {
          for await (const chunk of aiTutorChatStream({
            sessionId,
            userMessage,
          })) {
            controller.enqueue(encoder.encode(chunk));
          }
        } catch (streamError) {
          controller.error(streamError);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    const status =
      message.includes("Session not found") || message.includes("Document not found")
        ? 404
        : message.includes("Unauthorized")
          ? 401
          : 500;
    return new Response(JSON.stringify({ error: message }), {
      status,
      headers: { "Content-Type": "application/json" },
    });
  }
}
