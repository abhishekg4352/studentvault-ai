import { describe, expect, it } from "vitest";

import { trimNotice, trimTranscript } from "./transcript";
import type { ChatMessage } from "@/types/chat";

const user = (n: number): ChatMessage => ({ role: "user", content: `u${n}` });
const assistant = (n: number): ChatMessage => ({
  role: "assistant",
  content: `a${n}`,
});
const system = (t: string): ChatMessage => ({ role: "system", content: t });

/** n alternating user/assistant turns. */
const history = (n: number): ChatMessage[] =>
  Array.from({ length: n }, (_, i) => (i % 2 === 0 ? user(i) : assistant(i)));

describe("trimTranscript", () => {
  it("leaves a short conversation untouched", () => {
    const messages = history(10);
    const result = trimTranscript(messages, 50);

    expect(result.trimmed).toBe(false);
    expect(result.droppedCount).toBe(0);
    expect(result.messages).toEqual(messages);
  });

  it("does not trim at exactly the limit", () => {
    // Off-by-one here would drop a turn from every conversation that reaches
    // the boundary.
    expect(trimTranscript(history(50), 50).trimmed).toBe(false);
  });

  it("trims one message when one over", () => {
    const result = trimTranscript(history(51), 50);

    expect(result.trimmed).toBe(true);
    expect(result.droppedCount).toBe(1);
    expect(result.messages).toHaveLength(50);
  });

  it("drops the oldest turns, not the newest", () => {
    const result = trimTranscript(history(60), 10);

    expect(result.messages).toHaveLength(10);
    // The final turn is the question being asked — losing it would answer the
    // wrong thing.
    expect(result.messages[result.messages.length - 1]).toEqual(
      history(60)[59]
    );
    expect(result.dropped[0]).toEqual(history(60)[0]);
  });

  it("returns the dropped messages so they can be summarised", () => {
    const result = trimTranscript(history(60), 10);

    expect(result.dropped).toHaveLength(50);
    expect(result.droppedCount).toBe(result.dropped.length);
  });

  it("always preserves system messages", () => {
    const messages = [system("instructions"), ...history(60)];
    const result = trimTranscript(messages, 10);

    const kept = result.messages.filter((m) => m.role === "system");
    expect(kept).toEqual([system("instructions")]);
  });

  it("does not let system messages consume the history window", () => {
    // System messages are instructions, not history; counting them would
    // silently shrink how much conversation the user keeps.
    const messages = [system("a"), system("b"), ...history(20)];
    const result = trimTranscript(messages, 10);

    expect(result.messages.filter((m) => m.role !== "system")).toHaveLength(10);
    expect(result.messages.filter((m) => m.role === "system")).toHaveLength(2);
  });

  it("keeps system messages ahead of the retained history", () => {
    const result = trimTranscript([system("s"), ...history(20)], 5);
    expect(result.messages[0]).toEqual(system("s"));
  });

  it("handles a single-message conversation", () => {
    const result = trimTranscript([user(1)], 50);
    expect(result.trimmed).toBe(false);
    expect(result.messages).toEqual([user(1)]);
  });

  it("handles a conversation of only system messages", () => {
    const messages = [system("a"), system("b")];
    expect(trimTranscript(messages, 1).trimmed).toBe(false);
  });
});

describe("trimNotice", () => {
  it("singularises one message", () => {
    expect(trimNotice(1, false)).toContain("1 earlier message ");
  });

  it("pluralises several", () => {
    expect(trimNotice(12, false)).toContain("12 earlier messages");
  });

  it("says condensed when a summary replaced them", () => {
    expect(trimNotice(5, true)).toContain("condensed");
  });

  it("says trimmed when no summary was produced", () => {
    expect(trimNotice(5, false)).toContain("trimmed");
  });
});
