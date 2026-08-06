"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Bot,
  FilePlus2,
  Layers,
  ListChecks,
  Network,
  Send,
  Sparkles,
  StopCircle,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ChatChunk, ChatMessage } from "@/types/chat";

// ============================================================================
// AIChatPanel — the right sidebar chat. In single-document mode it streams
// from /api/workspace/[id]/chat; in multi-document mode it streams from
// /api/workspace/multi-chat with all selected documents as context.
// ============================================================================

export interface AIChatPanelProps {
  documentId: string;
  multiDocumentIds?: string[];
  pendingAiAction?: { action: string; text: string } | null;
  onAiActionConsumed?: () => void;
}

const SUGGESTED_QUESTIONS = [
  "Explain this document in simple terms",
  "Summarize the key concepts",
  "What are the most important definitions?",
  "Generate 5 practice questions",
  "Explain like I'm 10",
  "What would an exam ask about this?",
];

const QUICK_ACTIONS = [
  { id: "notes", label: "Notes", icon: FilePlus2 },
  { id: "flashcards", label: "Flashcards", icon: Layers },
  { id: "quiz", label: "Quiz", icon: ListChecks },
  { id: "mindmap", label: "Mind Map", icon: Network },
];

interface Msg extends ChatMessage {
  id: string;
}

let msgCounter = 0;
const nextId = () => `m-${++msgCounter}`;

export function AIChatPanel({
  documentId,
  multiDocumentIds,
  pendingAiAction,
  onAiActionConsumed,
}: AIChatPanelProps) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /**
   * Non-fatal message from the server — currently emitted when older turns
   * were trimmed or condensed to fit the context window. Shown so the user
   * always knows when history was dropped.
   */
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const messagesRef = useRef<Msg[]>([]);
  const isMulti = !!multiDocumentIds && multiDocumentIds.length > 0;

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, isStreaming]);

  // Handle AI actions triggered from reader selection.
  useEffect(() => {
    if (!pendingAiAction) return;
    const prompt = buildActionPrompt(pendingAiAction.action, pendingAiAction.text);
    void send(prompt);
    onAiActionConsumed?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAiAction]);

  function buildActionPrompt(action: string, text: string): string {
    const map: Record<string, string> = {
      explain: `Explain the following passage from the document, adapting to my level:\n\n"${text}"`,
      summarize: `Summarize the following passage from the document in 2-3 sentences:\n\n"${text}"`,
      simplify: `Simplify the following passage so a 10-year-old could understand it:\n\n"${text}"`,
      translate: `Translate the following passage into ${"English"} (or note the language and explain it in English):\n\n"${text}"`,
      flashcards: `Create 5 flashcards from the following passage. Format as a numbered list with Q: and A: lines:\n\n"${text}"`,
      quiz: `Create 3 quiz questions (with answers) from the following passage:\n\n"${text}"`,
      notes: `Convert the following passage into concise study notes with bullet points:\n\n"${text}"`,
      viva: `Generate viva/interview questions from the following passage with short model answers:\n\n"${text}"`,
    };
    return map[action] ?? `Explain: "${text}"`;
  }

  async function send(content: string) {
    const trimmed = content.trim();
    if (!trimmed || isStreaming) return;

    const userMsg: Msg = { id: nextId(), role: "user", content: trimmed };
    const next = [...messagesRef.current, userMsg];
    setMessages(next);
    messagesRef.current = next;
    setInput("");
    setError(null);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const endpoint = isMulti
        ? "/api/workspace/multi-chat"
        : `/api/workspace/${documentId}/chat`;

      const body = isMulti
        ? JSON.stringify({ documentIds: multiDocumentIds, messages: next })
        : JSON.stringify({ messages: next });

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const text = await res.text().catch(() => "");
        throw new Error(text || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantText = "";

      const assistantMsg: Msg = { id: nextId(), role: "assistant", content: "" };
      setMessages((prev) => [...prev, assistantMsg]);

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() ?? "";
        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith("data:")) continue;
          let chunk: ChatChunk;
          try {
            chunk = JSON.parse(line.slice(5).trim()) as ChatChunk;
          } catch {
            continue;
          }
          if (chunk.type === "delta" && chunk.content) {
            assistantText += chunk.content;
            setMessages((prev) => {
              const copy = [...prev];
              const last = copy[copy.length - 1];
              if (last && last.role === "assistant") {
                copy[copy.length - 1] = { ...last, content: assistantText };
              }
              return copy;
            });
          } else if (chunk.type === "notice") {
            setNotice(chunk.notice ?? null);
          } else if (chunk.type === "error") {
            throw new Error(chunk.error ?? "Stream error");
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(err instanceof Error ? err.message : "Something went wrong");
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }

  const stop = () => abortRef.current?.abort();

  return (
    <div className="flex h-full flex-col">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-border/50 px-4 py-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500/20 to-primary/10">
          <Sparkles className="h-4 w-4 text-violet-500" />
        </div>
        <div>
          <p className="text-sm font-semibold">AI Assistant</p>
          <p className="text-[11px] text-muted-foreground">
            {isMulti ? `${multiDocumentIds?.length} documents open` : "Document-grounded"}
          </p>
        </div>
      </div>

      {/* Suggested questions */}
      {messages.length === 0 && (
        <div className="space-y-1.5 border-b border-border/50 p-3">
          <p className="px-1 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Try asking
          </p>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => void send(q)}
              disabled={isStreaming}
              className="block w-full rounded-xl border border-border/50 bg-background/50 px-3 py-2 text-left text-xs text-muted-foreground transition-all hover:border-primary/30 hover:bg-primary/5 hover:text-foreground"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4 scrollbar-thin">
        <AnimatePresence initial={false}>
          {messages.map((m) => (
            <motion.div
              key={m.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}
            >
              {m.role === "assistant" && (
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-violet-500/10">
                  <Bot className="h-3.5 w-3.5 text-violet-500" />
                </div>
              )}
              <div
                className={cn(
                  "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3 py-2 text-[13px] leading-relaxed",
                  m.role === "user"
                    ? "bg-gradient-to-br from-primary to-primary/90 text-primary-foreground"
                    : "border border-border/40 bg-card/60"
                )}
              >
                {m.content || (isStreaming && m.role === "assistant" ? "…" : "")}
              </div>
              {m.role === "user" && (
                <div className="mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10">
                  <User className="h-3.5 w-3.5 text-primary" />
                </div>
              )}
            </motion.div>
          ))}
        </AnimatePresence>

        {notice && (
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-700 dark:text-amber-400">
            {notice}
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs text-destructive">
            {error}
          </div>
        )}
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-4 gap-1 border-t border-border/50 px-3 py-2">
        {QUICK_ACTIONS.map((qa) => {
          const Icon = qa.icon;
          return (
            <button
              key={qa.id}
              type="button"
              onClick={() => void send(`Open the ${qa.label.toLowerCase()} view for this document and tell me what to focus on first.`)}
              className="flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/5 hover:text-primary"
            >
              <Icon className="h-4 w-4" />
              {qa.label}
            </button>
          );
        })}
      </div>

      {/* Input */}
      <div className="flex items-end gap-2 border-t border-border/50 p-3">
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send(input);
            }
          }}
          placeholder={isMulti ? "Ask across all open documents…" : "Ask about this document…"}
          rows={1}
          disabled={isStreaming}
          className="min-h-[40px] max-h-28 flex-1 resize-none rounded-xl border-border/50 bg-background/70 text-sm"
        />
        {isStreaming ? (
          <Button type="button" variant="outline" size="icon" onClick={stop} className="h-10 w-10 shrink-0 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10">
            <StopCircle className="h-4 w-4" />
            <span className="sr-only">Stop</span>
          </Button>
        ) : (
          <Button type="button" size="icon" onClick={() => void send(input)} disabled={!input.trim()} className="h-10 w-10 shrink-0 rounded-xl">
            <Send className="h-4 w-4" />
            <span className="sr-only">Send</span>
          </Button>
        )}
      </div>
    </div>
  );
}
