import type { ChatMessage } from "@/types/chat";

/**
 * Transcript windowing.
 *
 * Long conversations must never be rejected — a tutoring session that becomes
 * too long is a success, not a client error. When history exceeds the context
 * window the oldest turns are dropped instead, and the caller tells the user
 * that it happened. Context is never discarded silently.
 *
 * Kept free of provider and server imports so it stays a pure, testable unit.
 */

export interface TrimResult {
  /** The transcript to send to the provider. */
  messages: ChatMessage[];
  /** Messages removed from the front of the history. */
  droppedCount: number;
  /** The dropped messages, so a caller can summarise them. */
  dropped: ChatMessage[];
  trimmed: boolean;
}

/**
 * Keeps the most recent `maxMessages` turns.
 *
 * System messages are instructions rather than history, so they are always
 * preserved and do not consume the window. The final message is always kept —
 * it is the question being asked.
 */
export function trimTranscript(
  messages: ChatMessage[],
  maxMessages: number
): TrimResult {
  const system = messages.filter((m) => m.role === "system");
  const history = messages.filter((m) => m.role !== "system");

  if (history.length <= maxMessages) {
    return { messages, droppedCount: 0, dropped: [], trimmed: false };
  }

  const keepFrom = history.length - maxMessages;
  const dropped = history.slice(0, keepFrom);
  const kept = history.slice(keepFrom);

  // System messages first so provider-side instruction handling stays
  // predictable, then the retained history in order.
  return {
    messages: [...system, ...kept],
    droppedCount: dropped.length,
    dropped,
    trimmed: true,
  };
}

/**
 * A compact stand-in for the turns that were dropped.
 *
 * Injected as a system message so the model still knows the conversation has
 * history, even when a real summary could not be produced.
 */
export function buildMemoryBlock(summary: string): ChatMessage {
  return {
    role: "system",
    content: `Earlier conversation summary (older turns were trimmed to fit the context window):\n${summary}`,
  };
}

/** Plain-text rendering of dropped turns, for handing to a summariser. */
export function renderForSummary(messages: ChatMessage[]): string {
  return messages
    .map((m) => `${m.role.toUpperCase()}: ${m.content}`)
    .join("\n\n");
}

/** User-facing notice. Never let trimming happen silently. */
export function trimNotice(droppedCount: number, summarised: boolean): string {
  const turns = `${droppedCount} earlier message${droppedCount === 1 ? "" : "s"}`;
  return summarised
    ? `This conversation is long, so ${turns} were condensed into a summary to stay within the context window.`
    : `This conversation is long, so ${turns} were trimmed to stay within the context window.`;
}
