import type { ChatMessage } from "@/types/chat";

/**
 * Options passed to a provider's chat() call.
 * Intentionally minimal for the MVP — extend as new providers are added.
 */
export interface ChatOptions {
  /** System prompt prepended to the conversation. */
  system?: string;

  /** Sampling temperature. Provider may ignore if unsupported. */
  temperature?: number;

  /** Request JSON output format (e.g., "json" for Ollama). Provider may ignore if unsupported. */
  format?: string;
}

/**
 * Provider-agnostic AI interface.
 *
 * Every concrete provider (Ollama today, OpenAI / Anthropic / etc. later)
 * must implement this contract so the API route and UI never change
 * when the underlying model is swapped.
 *
 * The `chat()` method returns an async iterable of incremental content
 * fragments so the caller can stream tokens to the browser via SSE.
 */
export interface AIProvider {
  /** Human-readable provider id, e.g. "ollama". */
  readonly id: string;

  /**
   * Run a chat completion and yield content fragments as they arrive.
   *
   * Implementations should:
   *   - Throw a meaningful Error if the upstream call fails.
   *   - Yield only the *delta* content (not the full message each tick).
   *   - Be cancellable via the surrounding AbortSignal — the route handler
   *     uses AbortController and the provider should pass it through.
   */
  chat(
    messages: ChatMessage[],
    options?: ChatOptions
  ): AsyncIterable<string>;
}
