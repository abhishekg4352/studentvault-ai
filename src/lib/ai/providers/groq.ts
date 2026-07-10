import type { ChatMessage } from "@/types/chat";
import { AIProvider, ChatOptions } from "./base";

const GROQ_API_BASE = "https://api.groq.com/openai/v1";

function getGroqApiKey(): string {
  const key = process.env.GROQ_API_KEY;
  if (!key) {
    throw new Error("GROQ_API_KEY environment variable is not set");
  }
  return key;
}

function getGroqModel(): string {
  return process.env.GROQ_MODEL || "llama-3.3-70b-versatile";
}

export class GroqProvider implements AIProvider {
  readonly id = "groq";

  async *chat(
    messages: ChatMessage[],
    options?: ChatOptions
  ): AsyncIterable<string> {
    const apiKey = getGroqApiKey();
    const model = getGroqModel();

    const groqMessages: Array<{ role: string; content: string }> = [];

    if (options?.system) {
      groqMessages.push({ role: "system", content: options.system });
    }

    for (const msg of messages) {
      groqMessages.push({ role: msg.role, content: msg.content });
    }

    const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: groqMessages,
        temperature: options?.temperature ?? 0.7,
        stream: true,
        ...(options?.format === "json" && { response_format: { type: "json_object" } }),
      }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "Unknown error");
      throw new Error(
        `GROQ API error (${response.status}): ${errorText}`
      );
    }

    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error("GROQ response body is not readable");
    }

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
          if (!trimmed || !trimmed.startsWith("data: ")) continue;

          const data = trimmed.slice(6);
          if (data === "[DONE]") continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              yield delta;
            }
          } catch {
            // Skip malformed JSON lines
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}
