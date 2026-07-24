"use client";

import { ChatContainer } from "@/components/chat/ChatContainer";
import { useWorkspaceContext } from "./WorkspaceProvider";

export function ChatTab() {
  const { document } = useWorkspaceContext();

  return (
    <div className="h-full">
      <ChatContainer documentId={document.id} />
    </div>
  );
}
