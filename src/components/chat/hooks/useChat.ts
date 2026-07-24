"use client";

import { useCallback, useRef, useState } from "react";
import type { ChatChunk, ChatMessage } from "@/types/chat";

type ChatState = {
  messages: ChatMessage[];
  isStreaming: boolean;
  error: string | null;
};

export function useChat(documentId?: string) {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isStreaming: false,
    error: null,
  });

  const abortRef = useRef<AbortController | null>(null);
  const messagesRef = useRef<ChatMessage[]>([]);

  // Keep messagesRef in sync with state
  const updateMessages = useCallback((updater: (prev: ChatMessage[]) => ChatMessage[]) => {
    setState((prev) => {
      const next = updater(prev.messages);
      messagesRef.current = next;
      return { ...prev, messages: next };
    });
  }, []);

  // + TUTOR: tracks whether to route to /tutor endpoint instead of /chat
  const tutorModeRef = useRef(false);

  const send = useCallback(async (content: string) => {
    const userMsg: ChatMessage = { role: "user", content };

    const currentMessages = messagesRef.current;
    const nextMessages = [...currentMessages, userMsg];
    messagesRef.current = nextMessages;

    setState((s) => ({
      ...s,
      messages: nextMessages,
      isStreaming: true,
      error: null,
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      // + TUTOR: route to /tutor when tutorMode is enabled, otherwise existing /chat
      const endpoint = documentId
        ? tutorModeRef.current
          ? `/api/workspace/${documentId}/tutor`
          : `/api/workspace/${documentId}/chat`
        : "/api/chat";

      const res = await fetch(endpoint, {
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

      // Add empty assistant message
      const assistantMsg: ChatMessage = { role: "assistant", content: "" };
      updateMessages((prev) => [...prev, assistantMsg]);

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
            updateMessages((prev) => {
              const msgs = [...prev];
              const last = msgs[msgs.length - 1];
              if (last && last.role === "assistant") {
                msgs[msgs.length - 1] = {
                  ...last,
                  content: assistantText,
                };
              }
              return msgs;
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
  }, [updateMessages, documentId]);

  const stop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return {
    messages: state.messages,
    isStreaming: state.isStreaming,
    error: state.error,
    send,
    stop,
    // + TUTOR: opt-in flag for the AI Tutor endpoint
    setTutorMode: (enabled: boolean) => {
      tutorModeRef.current = enabled;
    },
  };
}
