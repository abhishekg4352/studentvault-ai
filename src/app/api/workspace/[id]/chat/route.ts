import { NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

import { getProvider } from "@/lib/ai/providers";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentContext } from "@/lib/workspace/context";
import { SYSTEM_PROMPT } from "@/lib/ai/prompts/system";
import type { ChatChunk, ChatRequest } from "@/types/chat";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function sseEncode(chunk: ChatChunk): string {
  return `data: ${JSON.stringify(chunk)}\n\n`;
}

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
    return new Response(JSON.stringify({ error: "Missing workspace id" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // no-op
          }
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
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

  const validation = validateBody(rawBody);
  if (!validation.ok) {
    return new Response(JSON.stringify({ error: validation.message }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  const document = await DocumentManager.shared.load(id);
  if (!document) {
    return new Response(
      JSON.stringify({ error: "Workspace not found or access denied" }),
      {
        status: 404,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
  if (document.userId !== user.id) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const provider = getProvider();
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
