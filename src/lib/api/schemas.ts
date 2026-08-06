import { z } from "zod";

import { PRODUCT_LIMITS } from "@/config/product-limits";

/**
 * Request schemas shared across routes.
 *
 * Anything validated in more than one place belongs here — duplicated
 * validation drifts, and the looser copy becomes the vulnerability.
 */

/** A dynamic `[id]` segment that must be a UUID. */
export const uuidParams = z.object({ id: z.string().uuid() });

export const chatMessageSchema = z.object({
  role: z.enum(["user", "assistant", "system"]),
  content: z.string().min(1).max(PRODUCT_LIMITS.chat.maxMessageCharacters),
});

/**
 * A chat transcript.
 *
 * Deliberately has **no maximum length**. A conversation that outgrows the
 * context window is a successful tutoring session, not a client error, so the
 * transcript is trimmed by `prepareTranscript` rather than rejected here.
 *
 * The payload stays bounded by the per-message character cap above and the
 * platform's request body limit.
 */
export const chatMessagesSchema = z.array(chatMessageSchema).min(1);

/** Transcripts must end with the user's turn, or the model has nothing to answer. */
export function endsWithUserMessage(body: {
  messages: { role: string }[];
}): boolean {
  return body.messages[body.messages.length - 1]?.role === "user";
}

/** Paired with `endsWithUserMessage` in `.refine()`. */
export const LAST_MESSAGE_RULE: { message: string; path: (string | number)[] } = {
  message: "the last message must be from the user",
  path: ["messages"],
};
