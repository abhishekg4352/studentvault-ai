"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, StopCircle, Sparkles, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { useChat } from "./hooks/useChat";

interface ChatContainerProps {
  documentId?: string;
  tutorMode?: boolean;
}

export function ChatContainer({ documentId, tutorMode }: ChatContainerProps = {}) {
  const { messages, isStreaming, error, send, stop, setTutorMode } = useChat(documentId);

  useEffect(() => {
    setTutorMode(tutorMode ?? false);
  }, [tutorMode, setTutorMode]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, isStreaming]);

  const handleSubmit = () => {
    const value = inputRef.current?.value ?? "";
    if (!value.trim() || isStreaming) return;
    send(value);
    if (inputRef.current) inputRef.current.value = "";
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const [providerLabel, setProviderLabel] = useState<string | null>(null);

  useEffect(() => {
    // Fetch provider info from a lightweight endpoint
    fetch("/api/chat/provider")
      .then((r) => r.ok ? r.json() : null)
      .then((data) => {
        if (data?.label) setProviderLabel(data.label);
      })
      .catch(() => {/* ignore */});
  }, []);

  const subtitle = documentId
    ? "Chat with this document"
    : "Ask anything about your studies…";

  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-background via-background to-primary/[0.02]">
      {/* Header */}
      <header className="flex items-center gap-2 border-b border-border/50 frosted px-4 py-3 sm:px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10">
          <Sparkles className="h-4 w-4 text-primary" />
        </div>
        <h1 className="text-lg font-semibold">
          {documentId ? "Document Chat" : "AI Chat"}
        </h1>
        {providerLabel && (
          <span className="ml-auto rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            {providerLabel}
          </span>
        )}
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 scrollbar-thin">
        <div className="mx-auto flex max-w-3xl flex-col gap-4">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center gap-4 py-20 text-center">
              <div className="rounded-full bg-gradient-to-br from-primary/10 to-primary/5 p-4 shadow-inner">
                <Bot className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h2 className="text-xl font-semibold tracking-tight">
                  {documentId ? "Ask about this document" : "How can I help you study today?"}
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">{subtitle}</p>
              </div>
            </div>
          )}

          <AnimatePresence initial={false}>
            {messages.map((m, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={cn(
                  "flex w-full gap-3",
                  m.role === "user" ? "justify-end" : "justify-start"
                )}
              >
                {m.role === "assistant" && (
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary/10">
                    <Bot className="h-3.5 w-3.5 text-primary" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm shadow-sm sm:max-w-[75%]",
                    m.role === "user"
                      ? "bg-gradient-to-br from-primary to-primary/90 text-primary-foreground shadow-md shadow-primary/20"
                      : "bg-gradient-to-br from-card to-muted/50 text-foreground border border-border/40"
                  )}
                >
                  <p className="whitespace-pre-wrap break-words leading-relaxed">{m.content}</p>
                </div>
                {m.role === "user" && (
                  <div className="mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary">
                    <User className="h-3.5 w-3.5 text-primary-foreground" />
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>

          {error && (
            <div className="mx-auto w-full max-w-3xl rounded-xl border border-destructive/20 bg-gradient-to-br from-destructive/5 to-transparent px-4 py-3 text-sm text-destructive shadow-sm">
              <div className="flex items-start gap-2">
                <span className="mt-0.5">⚠️</span>
                <span>{error}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-border/50 frosted px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-end gap-2">
          <Textarea
            ref={inputRef}
            placeholder={subtitle}
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={isStreaming}
            className="min-h-[44px] max-h-32 resize-none rounded-xl border-border/50 bg-background/80 backdrop-blur-sm transition-all focus:ring-2 focus:ring-primary/20"
          />
          {isStreaming ? (
            <Button
              type="button"
              onClick={stop}
              variant="outline"
              size="icon"
              className="h-11 w-11 shrink-0 rounded-xl border-destructive/30 text-destructive hover:bg-destructive/10"
            >
              <StopCircle className="h-5 w-5" />
              <span className="sr-only">Stop</span>
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleSubmit}
              size="icon"
              disabled={isStreaming}
              className="h-11 w-11 shrink-0 rounded-xl shadow-md shadow-primary/20 transition-all duration-200 hover:shadow-lg hover:shadow-primary/30"
            >
              <Send className="h-5 w-5" />
              <span className="sr-only">Send</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
