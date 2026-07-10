"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  FileText,
  MessageSquare,
  StickyNote,
  HelpCircle,
  LayoutPanelLeft,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useWorkspaceContext } from "@/components/workspace/WorkspaceProvider";
import { LearningHubTab } from "@/components/workspace/LearningHubTab";
import { SummaryTab } from "@/components/workspace/SummaryTab";
import { ChatTab } from "@/components/workspace/ChatTab";
import { NotesTab } from "@/components/workspace/NotesTab";
import { QuestionsTab } from "@/components/workspace/QuestionsTab";
import { FlashcardsTab } from "@/components/workspace/FlashcardsTab";

const TABS = [
  { id: "learning_hub", label: "Learning Hub", icon: BookOpen },
  { id: "summary", label: "Summary", icon: FileText },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "notes", label: "Notes", icon: StickyNote },
  { id: "questions", label: "Questions", icon: HelpCircle },
  { id: "flashcards", label: "Flashcards", icon: LayoutPanelLeft },
] as const;

type TabId = (typeof TABS)[number]["id"];

function TabButton({
  label,
  icon: Icon,
  isActive,
  onClick,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all duration-200",
        isActive
          ? "text-primary"
          : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
      )}
    >
      {isActive && (
        <motion.div
          layoutId="activeTab"
          className="absolute inset-0 rounded-lg bg-primary/10 shadow-sm"
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
        />
      )}
      <Icon className="relative h-4 w-4" />
      <span className="relative hidden sm:inline">{label}</span>
    </button>
  );
}

function ActiveTabContent({ tabId }: { tabId: TabId }) {
  switch (tabId) {
    case "learning_hub":
      return <LearningHubTab />;
    case "summary":
      return <SummaryTab />;
    case "chat":
      return <ChatTab />;
    case "notes":
      return <NotesTab />;
    case "questions":
      return <QuestionsTab />;
    case "flashcards":
      return <FlashcardsTab />;
    default:
      return null;
  }
}

export function WorkspaceTabs() {
  const { activeTab, setActiveTab } = useWorkspaceContext();

  return (
    <div className="flex h-full flex-col">
      {/* Tab Navigation */}
      <div className="flex items-center gap-1 border-b border-border/50 frosted px-4 py-2">
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-thin">
          {TABS.map((tab) => (
            <TabButton
              key={tab.id}
              label={tab.label}
              icon={tab.icon}
              isActive={activeTab === tab.id}
              onClick={() => setActiveTab(tab.id)}
            />
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto scrollbar-thin">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="h-full"
          >
            <ActiveTabContent tabId={activeTab} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
