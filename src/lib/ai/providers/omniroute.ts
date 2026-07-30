import type { ChatMessage } from "@/types/chat";
import { AIProvider, ChatOptions } from "./base";

const OMNI_API_BASE = process.env.OMNI_API_BASE || "https://api.omniroute.com/v1";

function getOmniApiKey(): string {
  const key = process.env.OMNI_API_KEY;
  if (!key) {
    throw new Error("OMNI_API_KEY environment variable is not set");
  }
  return key;
}

function getOmniModel(): string {
  return process.env.OMNI_MODEL || "omni-default";
}

export class OmnirouteProvider implements AIProvider {
  readonly id = "omniroute";

  async *chat(messages: ChatMessage[], options?: ChatOptions): AsyncIterable<string> {
    const apiKey = getOmniApiKey();
    const model = getOmniModel();

    const payload: Record<string, unknown> = {
      model,
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      temperature: options?.temperature ?? 0.7,
      stream: true,
    };

    if (options?.format === "json") {
      payload.response_format = { type: "json_object" };
    }

    const res = await fetch(`${OMNI_API_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const text = await res.text().catch(() => "Unknown error");
      throw new Error(`OmniRoute API error (${res.status}): ${text}`);
    }

    const reader = res.body?.getReader();
    if (!reader) throw new Error("OmniRoute response body is not readable");

    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;
          // Attempt to parse JSON lines similar to SSE 'data:' from other providers
          const j = trimmed.startsWith("data: ") ? trimmed.slice(6) : trimmed;
          if (j === "[DONE]") continue;
          try {
            const parsed = JSON.parse(j);
            const delta = parsed.choices?.[0]?.delta?.content || parsed.choices?.[0]?.message?.content;
            if (delta) yield delta;
          } catch {
            // if not JSON, yield raw chunk
            yield trimmed;
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}
