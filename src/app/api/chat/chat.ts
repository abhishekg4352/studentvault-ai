import { NextRequest } from "next/server";
import { getProvider } from "@/lib/ai/providers";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import { createClient } from "@/lib/supabase/server";
import type { ChatChunk, ChatRequest } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sseEncode(chunk: ChatChunk): string {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

export async function POST(req: NextRequest) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  let body: ChatRequest;
  try {
    body = (await req.json()) as ChatRequest;
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON body" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return new Response(
      JSON.stringify({ error: "messages must be a non-empty array" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const last = body.messages[body.messages.length - 1];
  if (!last || last.role !== "user" || typeof last.content !== "string") {
    return new Response(
      JSON.stringify({ error: "last message must be a user message with string content" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }

  const provider = await getProvider();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const encoder = new TextEncoder();
      const send = (chunk: ChatChunk) =>
        controller.enqueue(encoder.encode(sseEncode(chunk)));

      try {
        for await (const delta of provider.chat(body.messages, {
          system: SYSTEM_PROMPT,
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
