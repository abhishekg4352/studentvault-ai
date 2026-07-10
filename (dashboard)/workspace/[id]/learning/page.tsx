import { notFound } from "next/navigation";

import { DocumentManager } from "@/lib/workspace/document";
import { getCachedLearningHub } from "@/lib/learning/engine";
import { LearningHub } from "@/components/learning/LearningHub";

export const metadata = {
  title: "Learning Hub | StudentVault",
  description: "A complete learning profile generated from your document.",
};

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LearningPage({ params }: PageProps) {
  const { id } = await params;
  if (!id) notFound();

  const document = await DocumentManager.shared.load(id);
  if (!document) notFound();

  const cached = await getCachedLearningHub(document);

  return <LearningHub documentId={document.id} initialHub={cached ?? null} />;
}
