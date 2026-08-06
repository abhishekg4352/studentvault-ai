import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { jsonError, sseEncode } from "@/lib/response";
import type { ChatChunk, ChatMessage } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface MultiChatRequest {
  ok: true;
  documentIds: string[];
  messages: ChatMessage[];
}

type MultiChatValidation = MultiChatRequest | { ok: false; message: string };

function validateBody(raw: unknown): MultiChatValidation {
  if (!raw || typeof raw !== "object") return { ok: false, message: "Invalid JSON body" };
  const obj = raw as Record<string, unknown>;
  if (!Array.isArray(obj.documentIds) || obj.documentIds.length === 0) {
    return { ok: false, message: "documentIds must be a non-empty array" };
  }
  if (!Array.isArray(obj.messages) || obj.messages.length === 0) {
    return { ok: false, message: "messages must be a non-empty array" };
  }
  for (const m of obj.messages) {
    if (!m || typeof m !== "object") return { ok: false, message: "Invalid message" };
    const msg = m as Record<string, unknown>;
    if (msg.role !== "user" && msg.role !== "assistant" && msg.role !== "system") {
      return { ok: false, message: "Invalid message role" };
    }
    if (typeof msg.content !== "string") return { ok: false, message: "Invalid message content" };
  }
  return {
    ok: true,
    documentIds: obj.documentIds as string[],
    messages: obj.messages as ChatMessage[],
  };
}

export async function POST(req: NextRequest): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const rawBody = await req.json().catch(() => null);
  const validation = validateBody(rawBody);
  if (!validation.ok) return jsonError(validation.message, 400);

  // Load every selected document, verifying ownership.
  const documents = [];
  const missing: string[] = [];
  for (const id of validation.documentIds) {
    const doc = await DocumentManager.shared.load(id);
    if (!doc || doc.userId !== user.id) {
      missing.push(id);
      continue;
    }
    documents.push(doc);
  }

  if (documents.length === 0) {
    return jsonError(
      missing.length > 0
        ? "None of the selected documents are accessible"
        : "No documents loaded",
      404
    );
  }

  const contextBlocks = documents
    .map((d) => buildDocumentContext(d))
    .join("\n\n");

  const provider = await getProvider();
  const system = `${SYSTEM_PROMPT}

You are in MULTI-DOCUMENT MODE inside a learning workspace. Several documents are open together (for example: lecture notes + lab manual + previous year questions + formula sheet).

The extracted text of ALL selected documents is below, separated by markers.

Rules:
- Answer using ONLY the information present in the provided documents.
- When different documents cover the same topic, cross-reference them and point out where they agree or differ.
- If the answer is not in any document, say: "I cannot find this information in the selected documents."
- Cite which document each part of your answer comes from (use the document name).

${contextBlocks}`;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (chunk: ChatChunk) =>
        controller.enqueue(encoder.encode(sseEncode(chunk)));

      try {
        for await (const delta of provider.chat(validation.messages, { system })) {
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
