import { z } from "zod";

import { createRoute, RATE_LIMITS, notFound } from "@/lib/api";
import {
  chatMessagesSchema,
  endsWithUserMessage,
  LAST_MESSAGE_RULE,
} from "@/lib/api/schemas";
import { getProvider } from "@/lib/ai/providers";
import { prepareTranscript } from "@/lib/ai/prepare-transcript";
import { PRODUCT_LIMITS } from "@/config/product-limits";
import { logError } from "@/lib/logger";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { sseEncode, SSE_HEADERS } from "@/lib/response";
import type { ChatChunk } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z
  .object({
    // Previously unbounded — a caller could pass any number of ids and every
    // one was concatenated into the prompt. MultiDocPicker enforces the same
    // ceiling so users are stopped in the UI rather than by a 400.
    documentIds: z
      .array(z.string().uuid())
      .min(1)
      .max(PRODUCT_LIMITS.multiDocumentChat.maxDocuments),
    messages: chatMessagesSchema,
  })
  .refine(endsWithUserMessage, LAST_MESSAGE_RULE);

/** POST /api/workspace/multi-chat — chat grounded in several documents (SSE). */
export const POST = createRoute({
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, body, limits }) => {
    // Loaded in parallel — these are independent reads, and serialising them
    // made latency scale with the number of selected documents.
    const loaded = await Promise.all(
      body.documentIds.map((id) => DocumentManager.shared.load(id))
    );

    // Silently drop anything the caller doesn't own; RLS already hides those
    // rows, so a foreign id simply resolves to null.
    const documents = loaded.filter(
      (doc): doc is NonNullable<typeof doc> => !!doc && doc.userId === userId
    );

    if (documents.length === 0) {
      throw notFound("None of the selected documents are accessible");
    }

    const contextBlocks = documents.map((d) => buildDocumentContext(d)).join("\n\n");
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

    const prepared = await prepareTranscript({
      messages: body.messages,
      maxMessages: limits.chat.maxContextMessages,
    });

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const encoder = new TextEncoder();
        const send = (chunk: ChatChunk) =>
          controller.enqueue(encoder.encode(sseEncode(chunk)));

        try {
          if (prepared.notice) send({ type: "notice", notice: prepared.notice });

          for await (const delta of provider.chat(prepared.messages, { system })) {
            send({ type: "delta", content: delta });
          }
          send({ type: "done" });
        } catch (err) {
          logError("workspace/multi-chat:provider", err);
          send({ type: "error", error: "The AI provider failed. Please try again." });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  },
});
