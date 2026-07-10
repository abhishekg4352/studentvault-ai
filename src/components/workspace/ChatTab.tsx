"use client";

import { ChatContainer } from "@/components/chat/ChatContainer";
import { useWorkspace } from "@/hooks/useWorkspace";

export function ChatTab() {
  const { document } = useWorkspace();

  return (
    <div className="h-full">
      <ChatContainer documentId={document.id} />
    </div>
  );
}
