import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import {
  aiTutorChatStream,
  getSession,
  createSession,
  listSessionsForDocument,
} from "@/lib/tutor/engine";
import type { TutorModeId } from "@/lib/tutor/constants";
import type { ChatChunk } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sseEncode(chunk: ChatChunk): string {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

interface TutorRequestBody {
  messages?: Array<{ role: string; content: string }>;
  documentId?: string;
  sessionId?: string;
  mode?: TutorModeId;
  createNew?: boolean;
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function getAuthedUser(): Promise<
  | { ok: true; supabase: ReturnType<typeof createServerClient>; userId: string }
  | { ok: false }
> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(
          cookiesToSet: Array<{
            name: string;
            value: string;
            options: {
              httpOnly?: boolean;
              maxAge?: number;
              path?: string;
              sameSite?: "lax" | "strict" | "none";
              secure?: boolean;
            };
          }>
        ) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // no-op for read-only contexts
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { ok: false };
  return { ok: true, supabase, userId: user.id };
}

function isTutorMode(value: unknown): value is TutorModeId {
  return (
    value === "explain" ||
    value === "socratic" ||
    value === "practice" ||
    value === "doubt" ||
    value === "viva_lite"
  );
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!id) {
    return jsonError("Missing workspace id", 400);
  }

  const auth = await getAuthedUser();
  if (!auth.ok) {
    return jsonError("Unauthorized", 401);
  }

  let body: TutorRequestBody;
  try {
    body = (await req.json()) as TutorRequestBody;
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const document = await DocumentManager.shared.load(id);
  if (!document) {
    return jsonError("Workspace not found", 404);
  }
  if (document.userId !== auth.userId) {
    return jsonError("Forbidden", 403);
  }

  // ---------------------------------------------------------------------
  // Mode 1: list sessions for sidebar
  // ---------------------------------------------------------------------
  if (body.createNew === false && !body.sessionId && !Array.isArray(body.messages)) {
    const sessions = await listSessionsForDocument(id);
    return new Response(JSON.stringify({ sessions }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ---------------------------------------------------------------------
  // Mode 2: create new session
  // ---------------------------------------------------------------------
  if (body.createNew === true) {
    if (!isTutorMode(body.mode)) {
      return jsonError("Invalid or missing mode", 400);
    }
    const session = await createSession({
      documentId: id,
      mode: body.mode,
    });
    if (!session) {
      return jsonError("Failed to create session", 500);
    }
    return new Response(JSON.stringify({ session }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // ---------------------------------------------------------------------
  // Mode 3: streaming chat (send a message)
  // ---------------------------------------------------------------------
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return jsonError("messages must be a non-empty array", 400);
  }

  if (!body.sessionId) {
    return jsonError("sessionId is required for streaming", 400);
  }

  const session = await getSession(body.sessionId);
  if (!session) {
    return jsonError("Session not found", 404);
  }
  if (session.userId !== auth.userId) {
    return jsonError("Forbidden", 403);
  }
  if (session.documentId !== id) {
    return jsonError("Session does not belong to this document", 400);
  }

  const last = body.messages[body.messages.length - 1];
  if (!last || last.role !== "user" || typeof last.content !== "string") {
    return jsonError(
      "last message must be a user message with string content",
      400
    );
  }

  // Load personalization context via Learning Hub cache (used by engine).
  // The engine reads the cache internally; we still build document context
  // here to mirror the chat route's system-prompt assembly pattern.
  const documentContext = buildDocumentContext(document);

  // We pass `documentContext` so future Tutor system prompts can include it.
  // Current engine builds its own system prompt via personalization.ts.
  void documentContext; // intentionally unused at the route layer

  // Ensure provider is initialized (mirrors chat route).
  const provider = getProvider();
  void provider; // provider is invoked inside aiTutorChatStream

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (chunk: ChatChunk) =>
        controller.enqueue(encoder.encode(sseEncode(chunk)));

      try {
        for await (const delta of aiTutorChatStream({
          sessionId: body.sessionId!,
          userMessage: last.content,
        })) {
          send({ type: "delta", content: delta });
        }
        send({ type: "done" });
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unknown error";
        send({ type: "error", error: message });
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
}
