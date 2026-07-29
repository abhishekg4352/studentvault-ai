import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import {
  aiTutorChatStream,
  createSession,
  getSession,
  listSessionsForDocument,
} from "@/lib/tutor/engine";
import type { TutorModeId } from "@/lib/tutor/constants";
import type { ChatChunk } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const sse = (c: ChatChunk) => `data: ${JSON.stringify(c)}\n\n`;

const jsonError = (msg: string, status: number) =>
  new Response(JSON.stringify({ error: msg }), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const isTutorMode = (v: unknown): v is TutorModeId =>
  v === "explain" ||
  v === "socratic" ||
  v === "practice" ||
  v === "doubt" ||
  v === "viva_lite";

const getAuthedUser = async () => {
  const store = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => store.getAll(),
        setAll: (cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) => {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              store.set(name, value, options)
            );
          } catch {}
        },
      },
    }
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { supabase, userId: user.id } : null;
};

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  if (!id) return jsonError("Missing workspace id", 400);

  const auth = await getAuthedUser();
  if (!auth) return jsonError("Unauthorized", 401);

  const body = (await req.json().catch(() => null)) as {
    messages?: Array<{ role: string; content: string }>;
    sessionId?: string;
    mode?: TutorModeId;
    createNew?: boolean;
  } | null;
  if (!body) return jsonError("Invalid JSON body", 400);

  const document = await DocumentManager.shared.load(id);
  if (!document) return jsonError("Workspace not found", 404);
  if (document.userId !== auth.userId) return jsonError("Forbidden", 403);

  if (body.createNew === true) {
    if (!isTutorMode(body.mode)) return jsonError("Invalid mode", 400);
    const session = await createSession({ documentId: id, mode: body.mode });
    if (!session) return jsonError("Failed to create session", 500);
    return Response.json({ session });
  }

  if (
    body.createNew === false &&
    !body.sessionId &&
    !Array.isArray(body.messages)
  ) {
    const sessions = await listSessionsForDocument(id);
    return Response.json({ sessions });
  }

  if (!body.sessionId) return jsonError("sessionId required", 400);

  const session = await getSession(body.sessionId);
  if (!session) return jsonError("Session not found", 404);
  if (session.userId !== auth.userId) return jsonError("Forbidden", 403);
  if (session.documentId !== id)
    return jsonError("Session does not belong to this document", 400);

  const last = body.messages?.at(-1);
  if (!last || last.role !== "user" || typeof last.content !== "string") {
    return jsonError("last message must be a user message", 400);
  }

  void getProvider();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const enc = new TextEncoder();
      const send = (c: ChatChunk) => controller.enqueue(enc.encode(sse(c)));
      try {
        for await (const delta of aiTutorChatStream({
          sessionId: body.sessionId!,
          userMessage: last.content,
        })) {
          send({ type: "delta", content: delta });
        }
        send({ type: "done" });
      } catch (err) {
        send({
          type: "error",
          error: err instanceof Error ? err.message : "Unknown error",
        });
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
