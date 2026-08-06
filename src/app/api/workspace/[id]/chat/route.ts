import { z } from "zod";

import { createRoute, RATE_LIMITS } from "@/lib/api";
import {
  chatMessagesSchema,
  endsWithUserMessage,
  LAST_MESSAGE_RULE,
  uuidParams,
} from "@/lib/api/schemas";
import { getProvider } from "@/lib/ai/providers";
import { prepareTranscript } from "@/lib/ai/prepare-transcript";
import { PRODUCT_LIMITS } from "@/config/product-limits";
import { logError } from "@/lib/logger";
import { assertOwnedDocument } from "@/lib/workspace/assert-owner";
import { buildDocumentContext } from "@/lib/workspace/context";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { sseEncode, SSE_HEADERS } from "@/lib/response";
import type { ChatChunk } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const bodySchema = z
  .object({ messages: chatMessagesSchema })
  .refine(endsWithUserMessage, LAST_MESSAGE_RULE);

/**
 * POST /api/workspace/[id]/chat — chat grounded in a single document, streamed
 * over SSE.
 */
export const POST = createRoute({
  params: uuidParams,
  body: bodySchema,
  rateLimit: RATE_LIMITS.ai,
  handler: async ({ userId, body, params }) => {
    // 404 rather than 403 for a document owned by someone else, so ids stay
    // non-enumerable.
    const document = await assertOwnedDocument(params.id, userId);

    const provider = await getProvider();
    const documentContext = buildDocumentContext(document);
    const system = `${SYSTEM_PROMPT}

You are chatting inside a document workspace. The extracted document text below has been loaded for this conversation.

You must answer the user's questions using ONLY the information present in the uploaded document text provided below. Do NOT use any external or general knowledge, assumptions, or information from other sources. If the answer cannot be found in the document, you must state: "I cannot find this information in the uploaded document." Do not attempt to answer using general knowledge.

${documentContext}`;

    const prepared = await prepareTranscript({
      messages: body.messages,
      maxMessages: PRODUCT_LIMITS.chat.maxContextMessages,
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
          // The status code is already sent once streaming starts, so errors
          // travel in-stream. Log the cause; emit a generic message, since
          // provider errors can carry keys and quota details.
          logError("workspace/chat:provider", err);
          send({ type: "error", error: "The AI provider failed. Please try again." });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, { headers: SSE_HEADERS });
  },
});
