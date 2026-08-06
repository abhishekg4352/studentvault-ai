import "server-only";

import { getProvider } from "@/lib/ai/providers";
import {
  buildMemoryBlock,
  renderForSummary,
  trimNotice,
  trimTranscript,
} from "@/lib/ai/transcript";
import { logError } from "@/lib/logger";
import type { ChatMessage } from "@/types/chat";

/**
 * Fits a conversation into the context window before it reaches the provider.
 *
 * Long conversations are never rejected. When history exceeds the window the
 * oldest turns are dropped, and — where possible — replaced by a short summary
 * so learning continuity survives. Either way the caller receives a notice to
 * show the user; context is never discarded silently.
 */

const SUMMARY_SYSTEM_PROMPT =
  "You compress tutoring conversations into a compact memory block. " +
  "Preserve what the student was trying to learn, what they understood, what " +
  "they got wrong, and any decisions or definitions established. Omit " +
  "pleasantries. Write at most 200 words of terse notes, not prose.";

export interface PreparedTranscript {
  messages: ChatMessage[];
  /** Present only when turns were trimmed; surface it to the user. */
  notice?: string;
}

export async function prepareTranscript(options: {
  messages: ChatMessage[];
  maxMessages: number;
  /** Set false to skip the extra model call and trim only. */
  summarize?: boolean;
}): Promise<PreparedTranscript> {
  const { messages, maxMessages, summarize = true } = options;

  const result = trimTranscript(messages, maxMessages);
  if (!result.trimmed) return { messages: result.messages };

  if (!summarize) {
    return {
      messages: result.messages,
      notice: trimNotice(result.droppedCount, false),
    };
  }

  try {
    const provider = await getProvider();

    let summary = "";
    for await (const delta of provider.chat(
      [{ role: "user", content: renderForSummary(result.dropped) }],
      { system: SUMMARY_SYSTEM_PROMPT, temperature: 0.2 }
    )) {
      summary += delta;
    }

    summary = summary.trim();
    if (!summary) throw new Error("summariser returned nothing");

    // The memory block leads, so the model reads the history before the turns
    // that follow it.
    return {
      messages: [buildMemoryBlock(summary), ...result.messages],
      notice: trimNotice(result.droppedCount, true),
    };
  } catch (err) {
    // Summarising is best-effort: a failure here must not fail the user's
    // actual question. Fall back to a plain trim and say so.
    logError("transcript:summarize", err);
    return {
      messages: result.messages,
      notice: trimNotice(result.droppedCount, false),
    };
  }
}
