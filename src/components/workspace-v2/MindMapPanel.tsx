"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Layers,
  ListChecks,
  Network,
  Sparkles,
  Target,
} from "lucide-react";
import { useMindMap, type MindMapNodeDto } from "@/lib/workspace-v2/hooks";
import { cn } from "@/lib/utils";

// ============================================================================
// MindMapPanel — renders the AI-generated document mind map as an interactive
// expandable tree. Clicking a node reveals its explanation/notes/quiz/
// flashcards actions, mirroring the "click any node to open" requirement.
// ============================================================================

interface MindMapPanelProps {
  documentId: string;
  onNavigate?: (module: string) => void;
}

function NodeItem({ node, depth, onNavigate }: { node: MindMapNodeDto; depth: number; onNavigate?: (m: string) => void }) {
  const [open, setOpen] = useState(depth < 1);
  const [explaining, setExplaining] = useState(false);
  const hasChildren = node.children.length > 0;

  const levelStyles: Record<string, string> = {
    root: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
    chapter: "border-primary/25 bg-primary/5",
    concept: "border-border/60 bg-card/60",
    definition: "border-amber-500/25 bg-amber-500/5",
  };

  const actionButtons: { id: string; label: string; icon: typeof BookOpen }[] = [
    { id: "explanation", label: "Explain", icon: Sparkles },
    { id: "notes", label: "Notes", icon: BookOpen },
    { id: "quiz", label: "Quiz", icon: Target },
    { id: "flashcards", label: "Flashcards", icon: Layers },
  ];

  return (
    <div>
      <div className="flex items-center gap-1.5">
        {hasChildren ? (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="rounded p-0.5 text-muted-foreground hover:bg-muted"
            aria-label={open ? "Collapse" : "Expand"}
          >
            {open ? <ChevronDown className="h-3.5 w-3.5" /> : <ChevronRight className="h-3.5 w-3.5" />}
          </button>
        ) : (
          <span className="w-4.5 w-[18px]" />
        )}
        <button
          type="button"
          onClick={() => setExplaining((e) => !e)}
          className={cn(
            "flex flex-1 items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left text-xs font-medium transition-all hover:shadow-sm",
            levelStyles[node.level] ?? levelStyles.concept
          )}
        >
          {node.level === "root" && <Network className="h-3.5 w-3.5 shrink-0" />}
          <span className="line-clamp-2">{node.label}</span>
        </button>
      </div>

      {/* Clicked-node action strip */}
      {explaining && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="ml-6 mt-1 overflow-hidden"
        >
          <div className="flex flex-wrap gap-1 rounded-xl border border-border/40 bg-background/50 p-1.5">
            {actionButtons
              .filter((a) => node.actions?.[a.id] !== false)
              .map((a) => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onNavigate?.(a.id === "flashcards" ? "flashcards" : a.id === "quiz" ? "quiz" : "summary")}
                    className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    <Icon className="h-3 w-3" />
                    {a.label}
                  </button>
                );
              })}
            <button
              type="button"
              onClick={() => onNavigate?.("comments")}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <ListChecks className="h-3 w-3" />
              Discuss
            </button>
          </div>
        </motion.div>
      )}

      {open && hasChildren && (
        <div className="ml-4 mt-1 space-y-1 border-l border-border/40 pl-3">
          {node.children.map((child) => (
            <NodeItem key={child.id} node={child} depth={depth + 1} onNavigate={onNavigate} />
          ))}
        </div>
      )}
    </div>
  );
}

export function MindMapPanel({ documentId, onNavigate }: MindMapPanelProps) {
  const { mindMap, loading } = useMindMap(documentId);

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-border/50 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">Mind Map</h2>
          <p className="text-[11px] text-muted-foreground">
            {mindMap
              ? `${mindMap.nodeCount} nodes · ${mindMap.source === "outline+hub" ? "AI enriched" : "from outline"}`
              : "Auto-generated from the document"}
          </p>
        </div>
        {mindMap && (
          <span className="flex items-center gap-1 rounded-full bg-violet-500/10 px-2.5 py-0.5 text-[10px] font-medium text-violet-500">
            <Sparkles className="h-3 w-3" />
            AI
          </span>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">
        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-9 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
        ) : mindMap ? (
          <div className="space-y-1.5">
            <p className="pb-2 text-[11px] text-muted-foreground">
              Click any node to open its explanation, notes, quiz or flashcards.
            </p>
            <NodeItem node={mindMap.root} depth={0} onNavigate={onNavigate} />
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-12 text-center">
            <Network className="h-8 w-8 text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">No mind map available for this document.</p>
          </div>
        )}
      </div>
    </div>
  );
}
