"use client";

import { QuizProvider, useQuizContext } from "./QuizProvider";
import { QuizWelcome } from "./QuizWelcome";
import { QuizActive } from "./QuizActive";
import { QuizResults } from "./QuizResults";

interface QuizTabProps {
  documentId: string;
  documentName: string;
}

function QuizExperience() {
  const { status } = useQuizContext();

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-6 sm:px-6">
      {status === "idle" && <QuizWelcome />}
      {status === "loading" && <QuizWelcome />}
      {status === "active" && <QuizActive />}
      {status === "review" && <QuizResults />}
    </div>
  );
}

export function QuizTab({ documentId, documentName }: QuizTabProps) {
  return (
    <QuizProvider documentId={documentId} documentName={documentName}>
      <QuizExperience />
    </QuizProvider>
  );
}
