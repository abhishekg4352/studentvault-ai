/**
 * Shared chat types used across UI, API, and provider layers.
 *
 * Keep this file dependency-free so it can be imported by both
 * client components and server-only code without polluting bundles.
 */

export type Role = "user" | "assistant" | "system";

/**
 * A message exchanged between user and assistant.
 * Mirrors what the provider layer receives and what the UI renders.
 */
export interface ChatMessage {
  role: Role;
  content: string;
}

/**
 * Body shape accepted by POST /api/chat.
 */
export interface ChatRequest {
  messages: ChatMessage[];
  documentId?: string;
}

/**
 * A single SSE chunk emitted by POST /api/chat.
 * The client parses these to append text to the streaming assistant message.
 */
export interface ChatChunk {
  /**
   * `notice` carries a non-fatal message for the user — currently emitted when
   * older turns were trimmed or condensed to fit the context window. The
   * stream continues normally afterwards.
   */
  type: "delta" | "done" | "error" | "notice";
  content?: string;
  error?: string;
  notice?: string;
}
