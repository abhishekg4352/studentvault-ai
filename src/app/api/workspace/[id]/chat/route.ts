import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { jsonError, sseEncode } from "@/lib/response";
import type { ChatChunk, ChatRequest } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ValidationResult {
  ok: true;
  messages: ChatRequest["messages"];
}

function validateBody(raw: unknown): ValidationResult | { ok: false; message: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, message: "Invalid JSON body" };
  }
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.messages) || obj.messages.length === 0) {
    return { ok: false, message: "messages must be a non-empty array" };
  }
  for (const m of obj.messages) {
    if (!m || typeof m !== "object") {
      return { ok: false, message: "Each message must be an object" };
    }
    const msg = m as Record<string, unknown>;
    if (
      msg.role !== "user" &&
      msg.role !== "assistant" &&
      msg.role !== "system"
    ) {
      return { ok: false, message: "Invalid message role" };
    }
    if (typeof msg.content !== "string") {
      return { ok: false, message: "Message content must be a string" };
    }
  }
  return { ok: true, messages: obj.messages as ChatRequest["messages"] };
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const { id } = await params;

  if (!id) {
    return jsonError("Missing workspace id", 400);
  }

  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const validation = validateBody(rawBody);
  if (!validation.ok) {
    return jsonError(validation.message, 400);
  }

  const document = await DocumentManager.shared.load(id);
  if (!document) {
    return jsonError("Workspace not found or access denied", 404);
  }
  if (document.userId !== user.id) {
    return jsonError("Forbidden", 403);
  }

  const provider = await getProvider();
  const documentContext = buildDocumentContext(document);
  const system = `${SYSTEM_PROMPT}

You are chatting inside a document workspace. The extracted document text below has been loaded for this conversation.

You must answer the user's questions using ONLY the information present in the uploaded document text provided below. Do NOT use any external or general knowledge, assumptions, or information from other sources. If the answer cannot be found in the document, you must state: "I cannot find this information in the uploaded document." Do not attempt to answer using general knowledge.

${documentContext}`;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (chunk: ChatChunk) =>
        controller.enqueue(encoder.encode(sseEncode(chunk)));

      try {
        for await (const delta of provider.chat(validation.messages, {
          system,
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
