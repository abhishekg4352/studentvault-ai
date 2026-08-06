import { NextRequest } from "next/server";
import { getProvider } from "@/lib/ai/providers";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { createClient } from "@/lib/supabase/server";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import { jsonError, sseEncode } from "@/lib/response";
import { buildStudentContextBlock } from "@/lib/profile/profile";
import type { ChatChunk, ChatRequest } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return jsonError("Unauthorized", 401);
  }

  let body: ChatRequest;
  try {
    body = (await req.json()) as ChatRequest;
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return jsonError("messages must be a non-empty array", 400);
  }

  // Build system prompt with document context if documentId is provided
  let systemPrompt = SYSTEM_PROMPT;
  if (body.documentId) {
    const document = await DocumentManager.shared.load(body.documentId);
    if (document && document.extractedText) {
      const documentContext = buildDocumentContext(document);
      systemPrompt = `${SYSTEM_PROMPT}\n\n${documentContext}\n\nWhen answering questions, use the document content above as your primary source. If the user asks about the document, refer to this content specifically.`;
    }
  }

  // Make the assistant aware of the student's education profile so answers
  // automatically match their level (school, BTech, UPSC prep, placement…).
  const { data: studentProfile } = await supabase
    .from("student_profile")
    .select("*")
    .eq("user_id", user.id)
    .maybeSingle();
  const studentContextBlock = buildStudentContextBlock(studentProfile);
  if (studentContextBlock) {
    systemPrompt = `${systemPrompt}\n\n${studentContextBlock}`;
  }

  const last = body.messages[body.messages.length - 1];
  if (!last || last.role !== "user" || typeof last.content !== "string") {
    return jsonError("last message must be a user message with string content", 400);
  }

  const provider = await getProvider();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (chunk: ChatChunk) =>
        controller.enqueue(encoder.encode(sseEncode(chunk)));

      try {
        for await (const delta of provider.chat(body.messages, {
          system: systemPrompt,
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
