"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Check,
  Copy,
  Highlighter,
  Minus,
  Plus,
  Search,
  SearchX,
  Sparkles,
  X,
} from "lucide-react";
import type { WorkspaceDocument } from "@/types/workspace";
import type { OutlineDto, AnnotationDto } from "@/lib/workspace-v2/hooks";
import { cn } from "@/lib/utils";

// ============================================================================
// SmartReader — renders the extracted document text as a clean reading pane.
// Features: smooth scrolling, search-in-document with highlight jumps, zoom,
// persisted highlight annotations, and a floating AI menu on text selection.
// ============================================================================

export interface SmartReaderProps {
  document: WorkspaceDocument;
  outline?: OutlineDto | null;
  annotations: AnnotationDto[];
  onAddAnnotation: (input: {
    kind: "highlight" | "bookmark" | "note";
    startOffset: number;
    endOffset: number;
    selectedText: string;
    color?: string | null;
  }) => void;
  onRemoveAnnotation: (id: string) => void;
  onAiAction: (action: string, selectedText: string) => void;
  /** Scroll the reader to this character offset (outline/bookmark jumps). */
  jumpTarget?: { offset: number; nonce: number } | null;
}

const AI_ACTIONS = [
  { id: "explain", label: "Explain" },
  { id: "summarize", label: "Summarize" },
  { id: "simplify", label: "Simplify" },
  { id: "translate", label: "Translate" },
  { id: "flashcards", label: "Flashcards" },
  { id: "quiz", label: "Quiz" },
  { id: "notes", label: "Notes" },
  { id: "viva", label: "Viva Qs" },
];

export function SmartReader({
  document,
  outline,
  annotations,
  onAddAnnotation,
  onRemoveAnnotation,
  onAiAction,
  jumpTarget,
}: SmartReaderProps) {
  const text = document.extractedText ?? "";
  const [fontScale, setFontScale] = useState(1);
  const [query, setQuery] = useState("");
  const [matchIndex, setMatchIndex] = useState(0);
  const [menu, setMenu] = useState<{ x: number; y: number; text: string; start: number; end: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const textPaneRef = useRef<HTMLParagraphElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const matches = useMemo(() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    const out: { start: number; end: number }[] = [];
    let idx = 0;
    while (idx < text.length) {
      const found = text.toLowerCase().indexOf(q, idx);
      if (found === -1) break;
      out.push({ start: found, end: found + q.length });
      idx = found + q.length;
    }
    return out;
  }, [query, text]);

  // Scroll the reading pane to a character offset (search matches, outline
  // sections and bookmarks). Offsets are relative to the text pane, which
  // excludes the title.
  const scrollToOffset = useCallback(
    (offset: number) => {
      const pane = textPaneRef.current;
      const scroller = containerRef.current;
      if (!pane || !scroller) return;
      const walker = globalThis.document.createTreeWalker(pane, NodeFilter.SHOW_TEXT);
      let acc = 0;
      let node: Node | null = walker.nextNode();
      while (node) {
        const len = node.textContent?.length ?? 0;
        if (acc + len >= offset) {
          const range = globalThis.document.createRange();
          range.setStart(node, Math.min(Math.max(offset - acc, 0), len));
          range.collapse(true);
          const rect = range.getBoundingClientRect();
          const containerRect = scroller.getBoundingClientRect();
          scroller.scrollTo({
            top: scroller.scrollTop + rect.top - containerRect.top - 24,
            behavior: "smooth",
          });
          return;
        }
        acc += len;
        node = walker.nextNode();
      }
    },
    []
  );

  // Jump to the current search match.
  useEffect(() => {
    if (matches.length === 0) return;
    const target = matches[Math.min(matchIndex, matches.length - 1)];
    scrollToOffset(target.start);
  }, [matchIndex, matches, scrollToOffset]);

  // Jump requests from the outline / bookmarks (via parent state).
  useEffect(() => {
    if (jumpTarget && jumpTarget.offset >= 0) {
      scrollToOffset(jumpTarget.offset);
    }
  }, [jumpTarget, scrollToOffset]);

  // Build highlighted segments for the visible text with annotation + search overlays.
  const segments = useMemo(() => {
    type Seg = { text: string; kind: "plain" | "match" | "annotation"; annotationId?: string; matchStart?: number };
    const segs: Seg[] = [];
    const highlights = annotations.filter((a) => a.kind === "highlight" && a.start_offset != null && a.end_offset != null);
    const events: { pos: number; type: "start" | "end"; seg: Seg }[] = [];

    // annotation events
    for (const a of highlights) {
      events.push({ pos: a.start_offset!, type: "start", seg: { text: "", kind: "annotation", annotationId: a.id } });
      events.push({ pos: a.end_offset!, type: "end", seg: { text: "", kind: "annotation", annotationId: a.id } });
    }
    // search match events
    for (const m of matches) {
      events.push({ pos: m.start, type: "start", seg: { text: "", kind: "match", matchStart: m.start } });
      events.push({ pos: m.end, type: "end", seg: { text: "", kind: "match", matchStart: m.start } });
    }
    events.sort((a, b) => a.pos - b.pos || (a.type === "start" ? -1 : 1));

    let cursor = 0;
    const active: Seg[] = [];
    for (const ev of events) {
      if (ev.pos < cursor) continue;
      if (ev.pos > cursor) {
        const plain = text.slice(cursor, ev.pos);
        if (plain) {
          if (active.length > 0) {
            segs.push({ text: plain, kind: active[active.length - 1].kind, annotationId: active[active.length - 1].annotationId });
          } else {
            segs.push({ text: plain, kind: "plain" });
          }
        }
      }
      if (ev.type === "start") {
        active.push(ev.seg);
      } else {
        const idx = active.findIndex((s) => s === ev.seg);
        if (idx !== -1) active.splice(idx, 1);
      }
      cursor = Math.max(cursor, ev.pos);
    }
    if (cursor < text.length) {
      const rest = text.slice(cursor);
      if (rest) {
        if (active.length > 0) {
          segs.push({ text: rest, kind: active[active.length - 1].kind, annotationId: active[active.length - 1].annotationId });
        } else {
          segs.push({ text: rest, kind: "plain" });
        }
      }
    }
    return segs;
  }, [text, annotations, matches]);

  // Text selection → AI menu
  const handleMouseUp = (e: React.MouseEvent | React.KeyboardEvent) => {
    // Let clicks on menu buttons pass through.
    if ((e.target as HTMLElement).closest("[data-ai-menu]")) return;
    const selection = window.getSelection();
    if (!selection || selection.isCollapsed || selection.rangeCount === 0) {
      setMenu(null);
      return;
    }
    const range = selection.getRangeAt(0);
    const selectedText = selection.toString().trim();
    if (selectedText.length < 3 || selectedText.length > 500) {
      setMenu(null);
      return;
    }

    // Compute offsets relative to the rendered text pane (excludes the title).
    const textPane = textPaneRef.current;
    if (!textPane) return;
    const pre = globalThis.document.createRange();
    pre.selectNodeContents(textPane);
    pre.setEnd(range.startContainer, range.startOffset);
    const start = pre.toString().length;
    const end = start + selectedText.length;

    const rect = range.getBoundingClientRect();
    const container = containerRef.current;
    const containerRect = container?.getBoundingClientRect() ?? textPane.getBoundingClientRect();
    setMenu({
      x: Math.min(rect.left - containerRect.left + rect.width / 2, containerRect.width - 320),
      y: Math.max(rect.top - containerRect.top - 12, 8),
      text: selectedText,
      start,
      end,
    });
  };

  const handleHighlight = () => {
    if (!menu) return;
    onAddAnnotation({
      kind: "highlight",
      startOffset: menu.start,
      endOffset: menu.end,
      selectedText: menu.text,
      color: "rgba(250, 204, 21, 0.35)",
    });
    setMenu(null);
  };

  const handleCopy = async () => {
    if (!menu) return;
    await navigator.clipboard.writeText(menu.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  const handleBookmark = () => {
    if (!menu) return;
    onAddAnnotation({
      kind: "bookmark",
      startOffset: menu.start,
      endOffset: menu.end,
      selectedText: menu.text,
    });
    setMenu(null);
  };

  const jumpToMatch = (dir: 1 | -1) => {
    if (matches.length === 0) return;
    setMatchIndex((prev) => (prev + dir + matches.length) % matches.length);
  };

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 border-b border-border/50 frosted px-3 py-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setFontScale((s) => Math.max(0.8, +(s - 0.1).toFixed(2)))}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Zoom out"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="w-10 text-center text-xs tabular-nums text-muted-foreground">
            {Math.round(fontScale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setFontScale((s) => Math.min(1.6, +(s + 0.1).toFixed(2)))}
            className="rounded-lg p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Zoom in"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-1 h-5 w-px bg-border/60" />

        {/* Search */}
        <div className="flex items-center gap-1">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              ref={searchInputRef}
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setMatchIndex(0);
              }}
              placeholder="Search in document…"
              className="h-8 w-44 rounded-lg border border-border/60 bg-background/60 pl-8 pr-7 text-sm focus:border-primary/40 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
          {query && matches.length > 0 && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span className="tabular-nums">
                {matchIndex + 1}/{matches.length}
              </span>
              <button
                type="button"
                onClick={() => jumpToMatch(-1)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Previous match"
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => jumpToMatch(1)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Next match"
              >
                ↓
              </button>
            </div>
          )}
          {query && matches.length === 0 && (
            <SearchX className="h-3.5 w-3.5 text-muted-foreground" />
          )}
        </div>

        <span className="ml-auto text-xs text-muted-foreground">
          {outline ? `${outline.chapterCount} sections · ${outline.wordCount.toLocaleString()} words` : ""}
        </span>
      </div>

      {/* Reading pane */}
      <div
        ref={containerRef}
        onMouseUp={handleMouseUp}
        onKeyUp={handleMouseUp}
        className="relative flex-1 overflow-y-auto scrollbar-thin"
        style={{ fontSize: `${15 * fontScale}px`, lineHeight: 1.75 }}
      >
        <div className="mx-auto max-w-3xl px-6 py-8">
          <h1 className="mb-6 text-2xl font-semibold tracking-tight">{document.name}</h1>
          {segments.length === 0 ? (
            <p className="text-muted-foreground">
              No readable text was extracted from this document.
            </p>
          ) : (
            <p ref={textPaneRef} className="whitespace-pre-wrap leading-relaxed">
              {segments.map((seg, i) =>
                seg.kind === "match" ? (
                  <mark
                    key={i}
                    className={cn(
                      "rounded-sm px-0.5",
                      (seg.matchStart ?? 0) % 800 < 400
                        ? "bg-yellow-300/40 text-inherit"
                        : "bg-amber-400/50 text-inherit"
                    )}
                  >
                    {seg.text}
                  </mark>
                ) : seg.kind === "annotation" ? (
                  <mark
                    key={i}
                    className="cursor-pointer rounded-sm px-0.5 transition-opacity hover:opacity-80"
                    style={{
                      backgroundColor: annotations.find((a) => a.id === seg.annotationId)?.color ?? "rgba(250,204,21,0.35)",
                    }}
                    onClick={() => seg.annotationId && onRemoveAnnotation(seg.annotationId)}
                    title="Click to remove highlight"
                  >
                    {seg.text}
                  </mark>
                ) : (
                  <span key={i}>{seg.text}</span>
                )
              )}
            </p>
          )}
        </div>

        {/* AI selection menu */}
        <AnimatePresence>
          {menu && (
            <motion.div
              data-ai-menu
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.15 }}
              className="absolute z-50"
              style={{ left: menu.x, top: menu.y }}
              onMouseDown={(e) => e.stopPropagation()}
            >
              <div className="w-80 overflow-hidden rounded-2xl border border-border/60 bg-card/95 shadow-2xl shadow-black/10 backdrop-blur-xl">
                <div className="flex items-center gap-2 border-b border-border/50 px-3 py-2">
                  <Sparkles className="h-3.5 w-3.5 text-violet-500" />
                  <span className="text-xs font-semibold">Ask AI about selection</span>
                  <button
                    type="button"
                    onClick={() => setMenu(null)}
                    className="ml-auto rounded p-0.5 text-muted-foreground hover:text-foreground"
                    aria-label="Close menu"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-1 p-2">
                  {AI_ACTIONS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        onAiAction(a.id, menu.text);
                        setMenu(null);
                      }}
                      className="rounded-lg px-1.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 border-t border-border/50 px-2 py-1.5">
                  <button
                    type="button"
                    onClick={handleHighlight}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-amber-600 transition-colors hover:bg-amber-500/10 dark:text-amber-400"
                  >
                    <Highlighter className="h-3.5 w-3.5" />
                    Highlight
                  </button>
                  <button
                    type="button"
                    onClick={handleBookmark}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-sky-600 transition-colors hover:bg-sky-500/10 dark:text-sky-400"
                  >
                    <Search className="h-3.5 w-3.5" />
                    Bookmark
                  </button>
                  <button
                    type="button"
                    onClick={handleCopy}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
