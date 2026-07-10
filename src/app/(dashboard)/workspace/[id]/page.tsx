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
  console.log("[DIAG] WorkspacePage: awaiting params");
  console.time("[DIAG] await params");
  let id: string;
  try {
    const resolved = await params;
    id = resolved.id;
    console.log("[DIAG] WorkspacePage: params resolved, id =", id);
  } catch (e) {
    console.error("[DIAG] *** CATCH: await params threw ***");
    console.error("[DIAG] Exception:", e);
    console.error("[DIAG] Stack:", (e as Error).stack);
    throw e;
  } finally {
    console.timeEnd("[DIAG] await params");
  }

  if (!id) {
    console.error("[DIAG] WorkspacePage: id is falsy, calling notFound()");
    notFound();
  }

  console.log("[DIAG] WorkspacePage: calling DocumentManager.shared.load()");
  console.time("[DIAG] DocumentManager.load");
  let document;
  try {
    document = await DocumentManager.shared.load(id);
    console.log("[DIAG] WorkspacePage: DocumentManager.load() returned:", document ? `id=${document.id}` : "null");
  } catch (e) {
    console.error("[DIAG] *** CATCH: DocumentManager.load() threw ***");
    console.error("[DIAG] Exception:", e);
    console.error("[DIAG] Stack:", (e as Error).stack);
    throw e;
  } finally {
    console.timeEnd("[DIAG] DocumentManager.load");
  }

  if (!document) {
    console.error("[DIAG] WorkspacePage: document is null/falsy, calling notFound()");
    notFound();
  }

  console.log("[DIAG] WorkspacePage: rendering <Workspace>");
  return <Workspace initialDocument={document} />;
}
