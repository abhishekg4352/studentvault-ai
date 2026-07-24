import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen } from "lucide-react";

import { DocumentManager } from "@/lib/workspace/document";
import { getCachedLearningHub } from "@/lib/learning/engine";
import { LearningHub } from "@/components/learning/LearningHub";
import { Button } from "@/components/ui/button";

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

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-background">
      <header className="flex items-center gap-3 border-b border-border/50 frosted px-4 py-3">
        <Button variant="ghost" size="sm" asChild className="shrink-0 rounded-lg">
          <Link href={`/workspace/${document.id}`} aria-label="Back to workspace">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 shadow-sm">
          <BookOpen className="h-4 w-4 text-primary" />
        </div>
        <h1 className="truncate text-sm font-semibold">{document.name}</h1>
      </header>
      <div className="flex-1 overflow-y-auto">
        <LearningHub documentId={document.id} initialHub={cached ?? null} />
      </div>
    </div>
  );
}
