"use client";

import { useEffect, useState, type ComponentType } from "react";
import {
  BookOpen,
  MessageSquare,
  NotepadText,
  ListChecks,
  Layers,
  GraduationCap,
  Sparkles,
  Lock,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { isQuizCompleted } from "@/lib/quiz/completion";
import { useWorkspaceContext } from "./WorkspaceProvider";
import { SummaryTab } from "./SummaryTab";
import { ChatTab } from "./ChatTab";
import { TutorTab } from "./TutorTab";
import { NotesTab } from "./NotesTab";
import { QuestionsTab } from "./QuestionsTab";
import { FlashcardsTab } from "./FlashcardsTab";
import { QuizTab } from "./quiz/QuizTab";
import type { WorkspaceTabId } from "@/types/workspace";

interface TabDefinition {
  id: WorkspaceTabId;
  label: string;
  icon: ComponentType<{ className?: string }>;
}

const TABS: TabDefinition[] = [
  { id: "summary", label: "Summary", icon: BookOpen },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "quiz", label: "Quiz", icon: Sparkles },
  { id: "ai_tutor", label: "AI Tutor", icon: GraduationCap },
  { id: "notes", label: "Notes", icon: NotepadText },
  { id: "questions", label: "Questions", icon: ListChecks },
  { id: "flashcards", label: "Flashcards", icon: Layers },
];

export function WorkspaceTabs() {
  const { activeTab, setActiveTab, document } = useWorkspaceContext();
  const [quizDone, setQuizDone] = useState<boolean>(false);

  useEffect(() => {
    setQuizDone(isQuizCompleted(document.id));

    const handleQuizCompleted = (e: Event) => {
      const customEvent = e as CustomEvent<{ documentId?: string }>;
      if (!customEvent.detail || customEvent.detail.documentId === document.id) {
        setQuizDone(true);
      }
    };

    window.addEventListener("quiz-completed", handleQuizCompleted);
    return () => {
      window.removeEventListener("quiz-completed", handleQuizCompleted);
    };
  }, [document.id]);

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="border-b border-border/50 bg-background/80 px-4 py-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const isLockedTutor = tab.id === "ai_tutor" && !quizDone;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/50"
                )}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
                {isLockedTutor && (
                  <Lock className="h-3 w-3 text-amber-500 ml-0.5" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {activeTab === "summary" ? (
          <SummaryTab />
        ) : activeTab === "chat" ? (
          <ChatTab />
        ) : activeTab === "quiz" ? (
          <QuizTab documentId={document.id} documentName={document.name} />
        ) : activeTab === "ai_tutor" ? (
          <TutorTab documentId={document.id} />
        ) : activeTab === "notes" ? (
          <NotesTab />
        ) : activeTab === "questions" ? (
          <QuestionsTab />
        ) : activeTab === "flashcards" ? (
          <FlashcardsTab />
        ) : null}
      </div>
    </div>
  );
}
