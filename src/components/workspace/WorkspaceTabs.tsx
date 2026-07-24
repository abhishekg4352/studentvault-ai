"use client";

import dynamic from "next/dynamic";
import { Suspense } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BookOpen,
  MessageSquare,
  NotepadText,
  ListChecks,
  Layers,
  GraduationCap,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { useWorkspaceContext } from "./WorkspaceProvider";
import {
  SummarySkeleton,
  FlashcardsSkeleton,
  QuestionsSkeleton,
  NotesSkeleton,
  ChatSkeleton,
  TutorSkeleton,
} from "./LoadingSkeletons";
import type { WorkspaceTabId } from "@/types/workspace";

// Dynamically import tab components to reduce initial bundle size.
// Only the active tab's code is fetched when the user clicks on it.
const SummaryTab = dynamic(
  () => import("./SummaryTab").then((m) => ({ default: m.SummaryTab })),
  { ssr: false }
);
const ChatTab = dynamic(
  () => import("./ChatTab").then((m) => ({ default: m.ChatTab })),
  { ssr: false }
);
const TutorTab = dynamic(
  () => import("./TutorTab").then((m) => ({ default: m.TutorTab })),
  { ssr: false }
);
const NotesTab = dynamic(
  () => import("./NotesTab").then((m) => ({ default: m.NotesTab })),
  { ssr: false }
);
const QuestionsTab = dynamic(
  () => import("./QuestionsTab").then((m) => ({ default: m.QuestionsTab })),
  { ssr: false }
);
const FlashcardsTab = dynamic(
  () => import("./FlashcardsTab").then((m) => ({ default: m.FlashcardsTab })),
  { ssr: false }
);

interface TabDefinition {
  id: WorkspaceTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TABS: TabDefinition[] = [
  { id: "summary", label: "Summary", icon: BookOpen },
  { id: "chat", label: "Chat", icon: MessageSquare },
  { id: "ai_tutor", label: "AI Tutor", icon: GraduationCap },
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

function TabFallback({ tabId }: { tabId: WorkspaceTabId }) {
  switch (tabId) {
    case "summary":
      return (
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <SummarySkeleton />
        </div>
      );
    case "notes":
      return <NotesSkeleton />;
    case "questions":
      return <QuestionsSkeleton />;
    case "flashcards":
      return <FlashcardsSkeleton />;
    case "chat":
      return (
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <ChatSkeleton />
        </div>
      );
    case "ai_tutor":
      return (
        <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
          <TutorSkeleton />
        </div>
      );
    default:
      return <div className="p-6 text-center text-muted-foreground">Loading...</div>;
  }
}

function ActiveTabContent({
  tabId,
  documentId,
}: {
  tabId: WorkspaceTabId;
  documentId: string;
}) {
  const fallback = <TabFallback tabId={tabId} />;

  switch (tabId) {
    case "summary":
      return (
        <Suspense fallback={fallback}>
          <SummaryTab />
        </Suspense>
      );
    case "chat":
      return (
        <Suspense fallback={fallback}>
          <ChatTab />
        </Suspense>
      );
    case "ai_tutor":
      return (
        <Suspense fallback={fallback}>
          <TutorTab documentId={documentId} />
        </Suspense>
      );
    case "notes":
      return (
        <Suspense fallback={fallback}>
          <NotesTab />
        </Suspense>
      );
    case "questions":
      return (
        <Suspense fallback={fallback}>
          <QuestionsTab />
        </Suspense>
      );
    case "flashcards":
      return (
        <Suspense fallback={fallback}>
          <FlashcardsTab />
        </Suspense>
      );
  }
}

export function WorkspaceTabs() {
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
