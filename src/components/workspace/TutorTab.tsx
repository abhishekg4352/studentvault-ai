"use client";

import { useEffect, useState } from "react";
import { Lock, Sparkles, ArrowRight, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChatContainer } from "@/components/chat/ChatContainer";
import { useWorkspaceContext } from "./WorkspaceProvider";
import { isQuizCompleted } from "@/lib/quiz/completion";

interface TutorTabProps {
  documentId: string;
}

export function TutorTab({ documentId }: TutorTabProps) {
  const { setActiveTab } = useWorkspaceContext();
  const [completed, setCompleted] = useState<boolean>(false);

  useEffect(() => {
    // Initial check
    setCompleted(isQuizCompleted(documentId));

    // Listen for completion event
    const handleQuizCompleted = (e: Event) => {
      const customEvent = e as CustomEvent<{ documentId?: string }>;
      if (!customEvent.detail || customEvent.detail.documentId === documentId) {
        setCompleted(true);
      }
    };

    window.addEventListener("quiz-completed", handleQuizCompleted);
    return () => {
      window.removeEventListener("quiz-completed", handleQuizCompleted);
    };
  }, [documentId]);

  if (!completed) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center justify-center gap-6 py-12 px-4 text-center">
        <div className="relative flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500/20 via-primary/10 to-amber-500/5 p-4 shadow-inner">
          <GraduationCap className="h-10 w-10 text-primary opacity-60" />
          <div className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-amber-500 text-white shadow-md">
            <Lock className="h-4 w-4" />
          </div>
        </div>

        <div className="space-y-2">
          <Badge
            variant="outline"
            className="gap-1.5 border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400"
          >
            <Lock className="h-3 w-3" /> Quiz Required First
          </Badge>

          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Complete the Quiz to Unlock AI Tutor
          </h2>

          <p className="mx-auto max-w-md text-sm text-muted-foreground leading-relaxed">
            The AI Tutor needs to assess your understanding first. Write the document quiz, and the AI Tutor will personalize its explanations, hints, and practice questions based on your performance!
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3">
          <Button
            size="lg"
            onClick={() => setActiveTab("quiz")}
            className="gap-2 rounded-xl shadow-md shadow-primary/20 transition-all hover:shadow-lg hover:shadow-primary/30"
          >
            <Sparkles className="h-4 w-4" />
            Take the Quiz Now
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    );
  }

  return <ChatContainer documentId={documentId} tutorMode />;
}
