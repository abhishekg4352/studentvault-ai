"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  PanelLeft,
  PanelLeftClose,
  PanelRight,
  PanelRightClose,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { WorkspaceDocument } from "@/types/workspace";
import { WorkspaceProvider, useWorkspaceContext } from "@/components/workspace/WorkspaceProvider";
import { WorkspaceHeader } from "@/components/workspace/WorkspaceHeader";
import { SummaryTab } from "@/components/workspace/SummaryTab";
import { FlashcardsTab } from "@/components/workspace/FlashcardsTab";
import { QuestionsTab } from "@/components/workspace/QuestionsTab";
import { QuizTab } from "@/components/workspace/quiz/QuizTab";
import { LearningHub } from "@/components/learning/LearningHub";
import { OutlinePanel, type WorkspaceModule } from "@/components/workspace-v2/OutlinePanel";
import { SmartReader } from "@/components/workspace-v2/SmartReader";
import { AIChatPanel } from "@/components/workspace-v2/AIChatPanel";
import { NotesPanel } from "@/components/workspace-v2/NotesPanel";
import { MindMapPanel } from "@/components/workspace-v2/MindMapPanel";
import { CommentsPanel } from "@/components/workspace-v2/CommentsPanel";
import { ProgressPanel } from "@/components/workspace-v2/ProgressPanel";
import { MultiDocPicker } from "@/components/workspace-v2/MultiDocPicker";
import { useDocumentOutline, useAnnotations } from "@/lib/workspace-v2/hooks";

// ============================================================================
// WorkspaceShell — the split-screen AI Learning Workspace.
//
//   [header]
//   [toolbar: panel toggles · multi-doc picker]
//   [left: OutlinePanel] [center: SmartReader / module panels] [right: AI chat · progress]
//
// Panels collapse independently and the divider handles resize them. Keyboard:
//   ⌘/Ctrl+B toggles the left rail, ⌘/Ctrl+\ toggles the right rail.
// ============================================================================

interface WorkspaceShellProps {
  initialDocument: WorkspaceDocument;
}

export function WorkspaceShell({ initialDocument }: WorkspaceShellProps) {
  return (
    <WorkspaceProvider document={initialDocument}>
      <ShellInner />
    </WorkspaceProvider>
  );
}

function ShellInner() {
  const { document } = useWorkspaceContext();
  const [module, setModule] = useState<WorkspaceModule>("reader");
  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [rightView, setRightView] = useState<"chat" | "progress">("chat");
  const [pendingAiAction, setPendingAiAction] = useState<{ action: string; text: string } | null>(null);
  const [jumpTarget, setJumpTarget] = useState<{ offset: number; nonce: number } | null>(null);
  const [multiDocIds, setMultiDocIds] = useState<string[]>([]);
  const [leftWidth, setLeftWidth] = useState(264);
  const [rightWidth, setRightWidth] = useState(352);

  const dragRef = useRef<"left" | "right" | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const { outline } = useDocumentOutline(document.id);
  const {
    annotations,
    add: addAnnotation,
    remove: removeAnnotation,
  } = useAnnotations(document.id);

  // Jump to an outline section or bookmark — always from the reader.
  const handleJump = useCallback((offset: number) => {
    setModule("reader");
    setJumpTarget({ offset, nonce: Date.now() });
  }, []);

  // Reader selection → AI action → open the chat with the prompt queued.
  const handleAiAction = useCallback((action: string, text: string) => {
    setRightOpen(true);
    setRightView("chat");
    setPendingAiAction({ action, text });
  }, []);

  const toggleDoc = useCallback((id: string) => {
    setMultiDocIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  // Keyboard shortcuts.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      if (e.key.toLowerCase() === "b") {
        e.preventDefault();
        setLeftOpen((o) => !o);
      } else if (e.key === "\\") {
        e.preventDefault();
        setRightOpen((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Draggable divider resizing.
  const startDrag = (side: "left" | "right") => (e: React.PointerEvent) => {
    e.preventDefault();
    dragRef.current = side;
    const startX = e.clientX;
    const startLeft = leftWidth;
    const startRight = rightWidth;
    const onMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      if (side === "left") {
        setLeftWidth(Math.min(400, Math.max(208, startLeft + dx)));
      } else {
        setRightWidth(Math.min(460, Math.max(300, startRight - dx)));
      }
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const renderModule = () => {
    switch (module) {
      case "reader":
        return (
          <SmartReader
            document={document}
            outline={outline}
            annotations={annotations}
            onAddAnnotation={addAnnotation}
            onRemoveAnnotation={removeAnnotation}
            onAiAction={handleAiAction}
            jumpTarget={jumpTarget}
          />
        );
      case "summary":
        return <SummaryTab />;
      case "mindmap":
        return <MindMapPanel documentId={document.id} onNavigate={(m) => setModule(m as WorkspaceModule)} />;
      case "notes":
        return <NotesPanel documentId={document.id} />;
      case "flashcards":
        return <FlashcardsTab />;
      case "quiz":
        return <QuizTab documentId={document.id} documentName={document.name} />;
      case "questions":
        return <QuestionsTab />;
      case "comments":
        return <CommentsPanel documentId={document.id} />;
      case "revision":
        return <LearningHub documentId={document.id} />;
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background">
      <WorkspaceHeader />

      {/* Toolbar */}
      <div className="flex items-center gap-1.5 border-b border-border/50 frosted px-3 py-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setLeftOpen((o) => !o)}
          className="rounded-lg text-muted-foreground"
          title="Toggle outline (⌘B)"
        >
          {leftOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeft className="h-4 w-4" />}
          <span className="hidden lg:inline">Outline</span>
        </Button>

        <MultiDocPicker currentDocumentId={document.id} selected={multiDocIds} onToggle={toggleDoc} />

        <div className="ml-auto flex items-center gap-1.5">
          {multiDocIds.length > 0 && (
            <span className="hidden items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-medium text-primary md:inline-flex">
              <MessageSquare className="h-3 w-3" />
              AI reads {multiDocIds.length + 1} documents
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setRightOpen((o) => !o)}
            className="rounded-lg text-muted-foreground"
            title="Toggle AI panel (⌘\\)"
          >
            {rightOpen ? <PanelRightClose className="h-4 w-4" /> : <PanelRight className="h-4 w-4" />}
            <span className="hidden lg:inline">AI</span>
          </Button>
        </div>
      </div>

      {/* Split screen */}
      <div ref={containerRef} className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Left rail */}
        {leftOpen && (
          <>
            <aside
              className="shrink-0 border-r border-border/50 bg-background/60 backdrop-blur-sm"
              style={{ width: leftWidth }}
            >
              <OutlinePanel
                outline={outline}
                annotations={annotations}
                activeModule={module}
                onModuleChange={setModule}
                onJumpToSection={handleJump}
              />
            </aside>
            <div
              role="separator"
              aria-orientation="vertical"
              onPointerDown={startDrag("left")}
              className="w-1 shrink-0 cursor-col-resize bg-border/0 transition-colors hover:bg-primary/20"
            />
          </>
        )}

        {/* Center */}
        <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {module === "reader" ? (
            renderModule()
          ) : (
            <div className="flex-1 overflow-y-auto p-4 scrollbar-thin">{renderModule()}</div>
          )}
        </main>

        {/* Right rail */}
        {rightOpen && (
          <>
            <div
              role="separator"
              aria-orientation="vertical"
              onPointerDown={startDrag("right")}
              className="w-1 shrink-0 cursor-col-resize bg-border/0 transition-colors hover:bg-primary/20"
            />
            <aside
              className="flex shrink-0 flex-col border-l border-border/50 bg-background/60 backdrop-blur-sm"
              style={{ width: rightWidth }}
            >
              {/* Chat / Progress switcher */}
              <div className="flex items-center justify-between border-b border-border/50 px-3 py-2">
                <div className="flex rounded-lg bg-muted/60 p-0.5">
                  {(["chat", "progress"] as const).map((view) => (
                    <button
                      key={view}
                      type="button"
                      onClick={() => setRightView(view)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-md px-3 py-1 text-[11px] font-medium transition-colors",
                        rightView === view
                          ? "bg-card text-foreground shadow-sm"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {view === "chat" ? <MessageSquare className="h-3 w-3" /> : <BarChart3 className="h-3 w-3" />}
                      {view === "chat" ? "AI Chat" : "Progress"}
                    </button>
                  ))}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setRightOpen(false)}
                  className="h-7 w-7 rounded-lg text-muted-foreground"
                  title="Hide AI panel"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>

              <div className="min-h-0 flex-1 overflow-hidden">
                {rightView === "chat" ? (
                  <AIChatPanel
                    documentId={document.id}
                    multiDocumentIds={multiDocIds}
                    pendingAiAction={pendingAiAction}
                    onAiActionConsumed={() => setPendingAiAction(null)}
                  />
                ) : (
                  <div className="h-full overflow-y-auto p-4 scrollbar-thin">
                    <ProgressPanel documentId={document.id} />
                  </div>
                )}
              </div>
            </aside>
          </>
        )}

        {/* Edge toggle pills when a panel is collapsed */}
        {!leftOpen && (
          <button
            type="button"
            onClick={() => setLeftOpen(true)}
            className="absolute left-0 top-1/2 z-30 flex h-14 w-6 -translate-y-1/2 items-center justify-center rounded-r-xl border border-l-0 border-border/60 bg-card/90 text-muted-foreground shadow-lg backdrop-blur transition-colors hover:text-primary"
            title="Show outline"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        )}
        {!rightOpen && (
          <button
            type="button"
            onClick={() => setRightOpen(true)}
            className="absolute right-0 top-1/2 z-30 flex h-14 w-6 -translate-y-1/2 items-center justify-center rounded-l-xl border border-r-0 border-border/60 bg-card/90 text-muted-foreground shadow-lg backdrop-blur transition-colors hover:text-primary"
            title="Show AI panel"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
