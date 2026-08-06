import type { ChatMessage } from "@/types/chat";
import type { AIProvider, ChatOptions } from "./base";

/**
 * Ollama chat-completion provider.
 *
 * Talks to a local Ollama server's /api/chat endpoint and parses
 * the streaming NDJSON response, yielding only the *delta* content
 * (the `message.content` field of each chunk).
 *
 * Configuration via env vars (read lazily inside the methods so
 * that env changes picked up at runtime in dev — required because
 * Next.js may evaluate this module before .env is loaded):
 *   - OLLAMA_BASE_URL   e.g. http://localhost:11434
 *   - OLLAMA_MODEL      e.g. llama3.1:8b
 */
export class OllamaProvider implements AIProvider {
  public readonly id = "ollama";

  private get baseUrl(): string {
    const url = process.env.OLLAMA_BASE_URL ?? process.env.OLLAMA_HOST;
    if (!url) {
      throw new Error(
        "OLLAMA_BASE_URL or OLLAMA_HOST is not set. Add one to .env.local (e.g. http://localhost:11434)."
      );
    }
    return url.replace(/\/+$/, "");
  }

  private get model(): string {
    const m = process.env.OLLAMA_MODEL;
    if (!m) {
      throw new Error(
        "OLLAMA_MODEL is not set. Add it to .env.local (e.g. llama3.1:8b)."
      );
    }
    return m;
  }

  public async *chat(
    messages: ChatMessage[],
    options?: ChatOptions
  ): AsyncIterable<string> {
    const payload = {
      model: this.model,
      stream: true,
      messages: this.toOllamaMessages(messages, options?.system),
      options: {
        temperature: options?.temperature ?? 0.7,
      },
      ...(options?.format && { format: options.format }),
    };

    const res = await fetch(`${this.baseUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok || !res.body) {
      const text = await res.text().catch(() => "");
      throw new Error(
        `Ollama request failed (${res.status} ${res.statusText}): ${text}`
      );
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // NDJSON: split on newlines, keep last partial in buffer.
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          try {
            const json = JSON.parse(trimmed) as {
              message?: { content?: string };
              done?: boolean;
              error?: string;
            };

            if (json.error) {
              throw new Error(`Ollama error: ${json.error}`);
            }

            const delta = json.message?.content;
            if (delta) {
              yield delta;
            }

            if (json.done) {
              return;
            }
          } catch (err) {
            if (err instanceof Error && err.message.startsWith("Ollama error")) {
              throw err;
            }
            // Skip malformed lines defensively.
          }
        }
      }
    } finally {
      try {
        reader.releaseLock();
      } catch {
        // ignore
      }
    }
  }

  /**
   * Prepend a system message if provided.
   * Ollama uses the same OpenAI-style role/content shape.
   */
  private toOllamaMessages(
    messages: ChatMessage[],
    system?: string
  ): ChatMessage[] {
    if (!system) return messages;
    return [{ role: "system", content: system }, ...messages];
  }
}

