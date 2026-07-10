"use client";

import { LearningHub } from "@/components/learning/LearningHub";
import { useWorkspace } from "@/hooks/useWorkspace";

export function LearningHubTab() {
  const { document } = useWorkspace();
  return <LearningHub documentId={document.id} initialHub={null} />;
}
