import { notFound } from "next/navigation";

import { DocumentManager } from "@/lib/workspace/document";
import { WorkspaceShell } from "@/components/workspace-v2/WorkspaceShell";

export const metadata = {
  title: "AI Learning Workspace | StudentVault",
  description: "Split-screen AI workspace for your documents.",
};

interface WorkspacePageProps {
  params: Promise<{ id: string }>;
}

export default async function WorkspacePage({ params }: WorkspacePageProps) {
  let id: string;
  try {
    const resolved = await params;
    id = resolved.id;
  } catch (e) {
    throw e;
  }

  if (!id) {
    notFound();
  }

  let document;
  try {
    document = await DocumentManager.shared.load(id);
  } catch (e) {
    throw e;
  }

  if (!document) {
    notFound();
  }

  return <WorkspaceShell initialDocument={document} />;
}
