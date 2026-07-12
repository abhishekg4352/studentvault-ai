"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  MessageSquare,
  NotepadText,
  ListChecks,
  Layers,
  GraduationCap, // + TUTOR
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useWorkspaceContext } from "./WorkspaceProvider";
import { SummaryTab } from "./SummaryTab";
import { ChatTab } from "./ChatTab";
import { TutorTab } from "./TutorTab"; // + TUTOR
import { NotesTab } from "./NotesTab";
import { QuestionsTab } from "./QuestionsTab";
import { FlashcardsTab } from "./FlashcardsTab";
import type { WorkspaceTabId } from "@/types/workspace";

interface TabDefinition {
  id: WorkspaceTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabDefinition[] = [
  { id: "summary", label: "Summary", icon: BookOpen },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "ai_tutor", label: "AI Tutor", icon: GraduationCap }, // + TUTOR
  { id: "notes", label: "Notes", icon: NotepadText },
  { id: "questions", label: "Questions", icon: ListChecks },
  { id: "flashcards", label: "Flashcards", icon: Layers },
];

function TabButton({
  tab,
  active,
  onSelect,
}: {
  tab: TabDefinition;
  active: boolean;
  onSelect: () => void;
}) {
  const Icon = tab.icon;
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "relative flex items-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
        active
          ? "text-foreground"
          : "text-muted-foreground hover:text-foreground"
      )}
      aria-pressed={active}
    >
      <Icon className="h-4 w-4" />
      <span className="hidden sm:inline">{tab.label}</span>
      {active && (
        <motion.span
          layoutId="workspace-tab-indicator"
          className="absolute inset-0 -z-10 rounded-md bg-muted"
          transition={{ type: "spring", stiffness: 350, damping: 30 }}
        />
      )}
    </button>
  );
}

function ActiveTabContent({
  tabId,
  documentId, // + TUTOR
}: {
  tabId: WorkspaceTabId;
  documentId: string; // + TUTOR
}) {
  switch (tabId) {
    case "summary":
      return <SummaryTab />;
    case "chat":
      return <ChatTab />;
    case "ai_tutor":
      return <TutorTab documentId={documentId} />; // + TUTOR
    case "notes":
      return <NotesTab />;
    case "questions":
      return <QuestionsTab />;
    case "flashcards":
      return <FlashcardsTab />;
  }
}

export function WorkspaceTabs() {
  // + TUTOR: read documentId from context (single source of truth)
  const { activeTab, setActiveTab, document } = useWorkspaceContext();
  const documentId = document.id;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <nav
        className="flex items-center gap-1 overflow-x-auto border-b bg-background px-4 py-2 sm:px-6"
        aria-label="Workspace sections"
      >
        {TABS.map((tab) => (
          <TabButton
            key={tab.id}
            tab={tab}
            active={activeTab === tab.id}
            onSelect={() => setActiveTab(tab.id)}
          />
        ))}
      </nav>

      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="h-full"
          >
            <ActiveTabContent tabId={activeTab} documentId={documentId} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
