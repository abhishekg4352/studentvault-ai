import type { ChatMessage } from "@/types/chat";
import type { AIProvider, ChatOptions } from "./base";

function getOpenAiApiKey(): string {
  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }
  return key;
}

function getOpenAiBaseUrl(): string {
  return (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(
    /\/+$/,
    ""
  );
}

function getOpenAiModel(): string {
  return process.env.OPENAI_MODEL || "gpt-4o-mini";
}

export class OpenAiProvider implements AIProvider {
  readonly id = "openai";

  async *chat(
    messages: ChatMessage[],
    options?: ChatOptions
  ): AsyncIterable<string> {
    const apiKey = getOpenAiApiKey();
    const baseUrl = getOpenAiBaseUrl();
    const payloadMessages: Array<{ role: string; content: string }> = [];

    if (options?.system) {
      payloadMessages.push({ role: "system", content: options.system });
    }

    for (const msg of messages) {
      payloadMessages.push({ role: msg.role, content: msg.content });
    }

    let res: Response;
    try {
      res = await fetch(`${baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: getOpenAiModel(),
          messages: payloadMessages,
          temperature: options?.temperature ?? 0.7,
          stream: true,
          ...(options?.format === "json" && {
            response_format: { type: "json_object" },
          }),
        }),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "fetch failed";
      throw new Error(
        `OpenAI-compatible API is not reachable at ${baseUrl}: ${message}`
      );
    }

    if (!res.ok) {
      const text = await res.text().catch(() => "Unknown error");
      throw new Error(`OpenAI-compatible API error (${res.status}): ${text}`);
    }

    const reader = res.body?.getReader();
    if (!reader) {
      throw new Error("OpenAI-compatible response body is not readable");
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
            if (delta) yield delta;
          } catch {
            // Skip malformed stream chunks.
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
}
