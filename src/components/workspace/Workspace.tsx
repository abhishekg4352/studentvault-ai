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
      <div className="flex h-screen flex-col">
        <WorkspaceHeader />
        <WorkspaceTabs />
      </div>
    </WorkspaceProvider>
  );
}