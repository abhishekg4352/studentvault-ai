"use client";

import { useState } from "react";
import {
  BookOpen,
  Brain,
  FileText,
  Layers,
  ListChecks,
  MessageSquare,
  Network,
  NotepadText,
  ScrollText,
  Sparkles,
  Target,
} from "lucide-react";
import type { OutlineDto, AnnotationDto } from "@/lib/workspace-v2/hooks";
import { cn } from "@/lib/utils";

// ============================================================================
// Left sidebar — document outline, bookmarks and the module navigator.
// ============================================================================

export type WorkspaceModule =
  | "reader"
  | "summary"
  | "notes"
  | "questions"
  | "flashcards"
  | "quiz"
  | "mindmap"
  | "revision"
  | "comments";

export interface OutlinePanelProps {
  outline: OutlineDto | null;
  annotations: AnnotationDto[];
  activeModule: WorkspaceModule;
  onModuleChange: (m: WorkspaceModule) => void;
  onJumpToSection?: (offset: number) => void;
  hasHub?: boolean;
}

const MODULES: { id: WorkspaceModule; label: string; icon: typeof BookOpen }[] = [
  { id: "reader", label: "Document", icon: FileText },
  { id: "summary", label: "Summary", icon: BookOpen },
  { id: "mindmap", label: "Mind Map", icon: Network },
  { id: "notes", label: "Notes", icon: NotepadText },
  { id: "flashcards", label: "Flashcards", icon: Layers },
  { id: "quiz", label: "Quiz", icon: Target },
  { id: "questions", label: "Questions", icon: ListChecks },
  { id: "comments", label: "Discussion", icon: MessageSquare },
];

function SectionTree({
  sections,
  depth,
  onJump,
}: {
  sections: OutlineDto["sections"];
  depth: number;
  onJump?: (offset: number) => void;
}) {
  return (
    <ul className={cn("space-y-0.5", depth > 0 && "ml-3 border-l border-border/40 pl-2")}>
      {sections.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onJump?.(s.offset)}
            className={cn(
              "group flex w-full items-start gap-1.5 rounded-lg px-2 py-1 text-left text-xs transition-colors hover:bg-muted/60",
              depth === 0 ? "font-medium text-foreground" : "text-muted-foreground"
            )}
          >
            <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-primary/50 transition-colors group-hover:bg-primary" />
            <span className="line-clamp-2">{s.title}</span>
          </button>
          {s.children.length > 0 && (
            <SectionTree sections={s.children} depth={depth + 1} onJump={onJump} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function OutlinePanel({
  outline,
  annotations,
  activeModule,
  onModuleChange,
  onJumpToSection,
  hasHub,
}: OutlinePanelProps) {
  const [showOutline, setShowOutline] = useState(true);
  const bookmarks = annotations.filter((a) => a.kind === "bookmark");
  const highlights = annotations.filter((a) => a.kind === "highlight");

  return (
    <div className="flex h-full flex-col overflow-y-auto scrollbar-thin">
      {/* Module navigator */}
      <div className="space-y-0.5 p-3">
        <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
          Learning modules
        </p>
        {MODULES.map((m) => {
          const Icon = m.icon;
          const active = activeModule === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onModuleChange(m.id)}
              className={cn(
                "group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                active
                  ? "bg-gradient-to-r from-primary/15 to-primary/5 text-primary shadow-sm"
                  : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
              )}
            >
              <Icon className={cn("h-4 w-4 transition-transform", active && "scale-110")} />
              {m.label}
              {m.id === "summary" && hasHub && (
                <Sparkles className="ml-auto h-3 w-3 text-violet-500" />
              )}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => onModuleChange("revision")}
          className={cn(
            "group flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-all",
            activeModule === "revision"
              ? "bg-gradient-to-r from-primary/15 to-primary/5 text-primary shadow-sm"
              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
          )}
        >
          <ScrollText className="h-4 w-4" />
          Revision Notes
        </button>
      </div>

      <div className="mx-3 border-t border-border/50" />

      {/* Bookmarks */}
      {bookmarks.length > 0 && (
        <div className="p-3">
          <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Bookmarks · {bookmarks.length}
          </p>
          <ul className="space-y-1">
            {bookmarks.slice(0, 8).map((b) => (
              <li key={b.id}>
                <button
                  type="button"
                  onClick={() => onJumpToSection?.(b.start_offset ?? 0)}
                  className="line-clamp-2 w-full rounded-lg px-2 py-1.5 text-left text-xs text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                >
                  “{b.selected_text?.slice(0, 60) ?? "Bookmark"}”
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {highlights.length > 0 && (
        <div className="px-3 pb-2">
          <p className="px-2 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            Highlights · {highlights.length}
          </p>
        </div>
      )}

      <div className="mx-3 border-t border-border/50" />

      {/* Document outline */}
      <div className="flex-1 p-3">
        <button
          type="button"
          onClick={() => setShowOutline((s) => !s)}
          className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left"
        >
          <span className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/70">
            <Brain className="h-3.5 w-3.5" />
            Document outline
          </span>
          <span className="text-muted-foreground">{showOutline ? "−" : "+"}</span>
        </button>

        {showOutline && (
          <div className="mt-1">
            {outline && outline.sections.length > 0 ? (
              <SectionTree sections={outline.sections} depth={0} onJump={onJumpToSection} />
            ) : (
              <p className="px-2 py-2 text-xs text-muted-foreground">
                No clear sections detected — the document may be a continuous text.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
