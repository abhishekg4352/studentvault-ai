"use client";

import { LearningHub } from "@/components/learning/LearningHub";
import { useWorkspaceContext } from "./WorkspaceProvider";

export function LearningHubTab() {
  const { document } = useWorkspaceContext();
  return <LearningHub documentId={document.id} initialHub={null} />;
}
