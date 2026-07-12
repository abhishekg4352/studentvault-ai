"use client";

import { ChatContainer } from "@/components/chat/ChatContainer";

interface TutorTabProps {
  documentId: string;
}

export function TutorTab({ documentId }: TutorTabProps) {
  return <ChatContainer documentId={documentId} tutorMode />;
}
