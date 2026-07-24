"use client";

import { useEffect } from "react";
import { useWorkspaceContext } from "./WorkspaceProvider";
import { ErrorState } from "./ErrorState";
import { FlashcardsSkeleton } from "./LoadingSkeletons";
import { FlashcardsView } from "./FlashcardsView";

export function FlashcardsTab() {
  const { outputs, runAction } = useWorkspaceContext();
  const cell = outputs.flashcards;

  useEffect(() => {
    if (cell.status === "idle") {
      void runAction("flashcards");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (cell.status === "loading" || cell.status === "idle") {
    return <FlashcardsSkeleton />;
  }

  if (cell.status === "error") {
    return (
      <ErrorState
        message={cell.error ?? "Failed to generate flashcards"}
        onRetry={() => {
          void runAction("flashcards", { regenerate: true });
        }}
      />
    );
  }

  if (cell.status === "ready" && cell.data) {
    return <FlashcardsView data={cell.data} />;
  }

  return null;
}
