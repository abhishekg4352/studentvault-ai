"use client";

import { ChatContainer } from "@/components/chat/ChatContainer";

export const TutorTab = ({ documentId }: { documentId: string }) => (
  <ChatContainer documentId={documentId} tutorMode />
);
