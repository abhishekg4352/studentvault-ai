import { z } from "zod";

import { createRoute, RATE_LIMITS } from "@/lib/api";
import { getProvider } from "@/lib/ai/providers";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { logError } from "@/lib/logger";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import { sseEncode, SSE_HEADERS } from "@/lib/response";
import { buildStudentContextBlock } from "@/lib/profile/profile";
import type { ChatChunk } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const messageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1).max(20_000),
});

const bodySchema = z
  .object({
    // Capped so a caller cannot push an unbounded transcript — and therefore an
    // unbounded token bill — through the provider in a single request.
    messages: z.array(messageSchema).min(1).max(50),
    documentId: z.string().uuid().optional(),
  })
  .refine((b) => b.messages[b.messages.length - 1]?.role === "user", {
    message: "the last message must be from the user",
    path: ["messages"],
  });

/** POST /api/chat — general chat, streamed over SSE. */
export const POST = createRoute({
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ supabase, userId, body }) => {
    let systemPrompt = SYSTEM_PROMPT;

    // Document context. DocumentManager.load resolves against the caller's own
    // session and its cache key is scoped per user, so RLS keeps another user's
    // document out of this prompt.
    if (body.documentId) {
      const document = await DocumentManager.shared.load(body.documentId);
      if (document?.extractedText) {
        const documentContext = buildDocumentContext(document);
        systemPrompt = `${SYSTEM_PROMPT}\n\n${documentContext}\n\nWhen answering questions, use the document content above as your primary source. If the user asks about the document, refer to this content specifically.`;
      }
    }

    // Make the assistant aware of the student's education profile so answers
    // automatically match their level (school, BTech, UPSC prep, placement…).
    const { data: studentProfile } = await supabase
      .from("student_profile")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle();

    const studentContextBlock = buildStudentContextBlock(studentProfile);
    if (studentContextBlock) {
      systemPrompt = `${systemPrompt}\n\n${studentContextBlock}`;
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
          // Once streaming has begun the status code is already sent, so the
          // error has to travel in-stream. Log the real cause and emit a
          // generic message — provider errors can carry keys and quota details.
          logError("chat:provider", err);
          send({ type: "error", error: "The AI provider failed. Please try again." });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  },
});
