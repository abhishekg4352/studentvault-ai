"use client";

import { WorkspaceProvider } from "./WorkspaceProvider";
import { WorkspaceHeader } from "./WorkspaceHeader";
import { WorkspaceTabs } from "./WorkspaceTabs";

import type { WorkspaceDocument } from "@/types/workspace";

interface WorkspaceProps {
  initialDocument: WorkspaceDocument;
}

export function Workspace({
  initialDocument,
}: WorkspaceProps) {
  return (
    <WorkspaceProvider document={initialDocument}>
      <div className="fixed inset-0 z-40 flex flex-col bg-background">
        <WorkspaceHeader />
        <WorkspaceTabs />
      </div>
    </WorkspaceProvider>
  );
}