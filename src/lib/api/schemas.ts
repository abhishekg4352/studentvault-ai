import { z } from "zod";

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
  content: z.string().min(1).max(20_000),
});

/**
 * A chat transcript.
 *
 * Bounded deliberately: the provider bills per token, so an unbounded
 * transcript is an unbounded invoice. 50 messages × 20k chars is far above any
 * legitimate session and far below anything that could be used as an attack.
 */
export const chatMessagesSchema = z.array(chatMessageSchema).min(1).max(50);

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
