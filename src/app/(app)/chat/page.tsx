import { ChatContainer } from "@/components/chat/ChatContainer";

export const metadata = {
  title: "AI Chat | StudentVault",
  description: "Chat with your StudentVault AI study assistant.",
};

export default function ChatPage() {
  return (
    <div className="-m-6 flex min-h-[calc(100vh-4rem)] flex-col lg:min-h-screen">
      <ChatContainer />
    </div>
  );
}
