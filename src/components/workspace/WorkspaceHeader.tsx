"use client";

import Link from "next/link";
import { ArrowLeft, BrainCircuit, FileText,  BookOpen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useWorkspaceContext } from "@/components/workspace/WorkspaceProvider";

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export function WorkspaceHeader() {
  const { document: doc } = useWorkspaceContext();

  return (
    <header className="flex items-center gap-3 border-b border-border/50 frosted px-4 py-3">
      <Button variant="ghost" size="sm" asChild className="shrink-0 rounded-lg">
        <Link href="/vault" aria-label="Back to vault">
          <ArrowLeft className="h-4 w-4" />
        </Link>
      </Button>

      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 shadow-sm">
        <FileText className="h-4 w-4 text-primary" />
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-2">
        <h1 className="truncate text-sm font-semibold">{doc?.name ?? "Untitled"}</h1>
        {doc && (
          <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
            <span className="text-border">|</span>
            <span>{formatBytes(doc.size)}</span>
            <span>{doc.sourceChars?.toLocaleString()} chars</span>
          </div>
        )}
        {doc && doc.extractedText && doc.extractedText.length > 12000 && (
          <Badge variant="outline" className="border-amber-500/30 bg-amber-500/5 text-[10px] text-amber-600">
            Truncated
          </Badge>
        )}
      </div>

      <div className="flex items-center gap-2">
        <span className="hidden rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary lg:inline-flex items-center gap-1.5">
          <BrainCircuit className="h-3 w-3" />
          AI Workspace
        </span>
        <Button variant="outline" size="sm" asChild className="rounded-lg border-border/50 hover:bg-accent/50">
          <Link href={`/workspace/${doc?.id}/learning`}>
            <BookOpen className="mr-1.5 h-3.5 w-3.5" />
            Learning Hub
          </Link>
        </Button>
      </div>
    </header>
  );
}
