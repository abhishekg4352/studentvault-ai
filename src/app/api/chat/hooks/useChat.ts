"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatChunk, ChatMessage } from "@/types/chat";

type ChatState = {
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
};

export function useChat() {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isStreaming: false,
    error: null,
  });

  const abortRef = useRef<AbortController | null>(null);

  const send = useCallback(async (content: string) => {
    const userMsg: ChatMessage = { role: "user", content };
    const nextMessages = [...state.messages, userMsg];

    setState((s) => ({
      ...s,
      messages: [...s.messages, userMsg],
      isStreaming: true,
      error: null,
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        throw new Error(
          res.status === 401
            ? "You must be signed in to chat."
            : `Request failed (${res.status}): ${text || res.statusText}`
        );
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";

      setState((s) => ({
        ...s,
        messages: [...s.messages, { role: "assistant", content: "" }],
      }));

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload) continue;

          let chunk: ChatChunk;
          try {
            chunk = JSON.parse(payload) as ChatChunk;
          } catch {
            continue;
          }

          if (chunk.type === "delta" && chunk.content) {
            assistantText += chunk.content;
            setState((s) => {
              const msgs = [...s.messages];
              const last = msgs[msgs.length - 1];
              if (last && last.role === "assistant") {
                msgs[msgs.length - 1] = {
                  ...last,
                  content: assistantText,
                };
              }
              return { ...s, messages: msgs };
            });
          } else if (chunk.type === "error") {
            throw new Error(chunk.error ?? "Unknown error from server");
          } else if (chunk.type === "done") {
            // stream complete
          }
        }
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        // user stopped — keep whatever was streamed
      } else {
        setState((s) => ({
          ...s,
          error: err instanceof Error ? err.message : "Something went wrong",
        }));
      }
    } finally {
      setState((s) => ({ ...s, isStreaming: false }));
      abortRef.current = null;
    }
  }, [state.messages]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    messages: state.messages,
    isStreaming: state.isStreaming,
    error: state.error,
    send,
    stop,
  };
}
