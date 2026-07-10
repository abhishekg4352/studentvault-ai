import { notFound } from "next/navigation";

import { DocumentManager } from "@/lib/workspace/document";
import { Workspace } from "@/components/workspace/Workspace";

export const metadata = {
  title: "Workspace | StudentVault",
  description: "AI-powered workspace for your documents.",
};

interface WorkspacePageProps {
  params: Promise<{ id: string }>;
}

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  const { id } = await params;

  if (!id) {
    notFound();
  }

  const document = await DocumentManager.shared.load(id);

  if (!document) {
    notFound();
  }

  return <Workspace initialDocument={document} />;
}
