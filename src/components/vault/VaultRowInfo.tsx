"use client";

import { FileText, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getFileTypeLabel, formatBytes, formatDate } from "@/components/vault/vault-row-helpers";
import type { OwnedDocument } from "@/lib/vault/ownership";

interface VaultRowInfoProps {
  doc: OwnedDocument;
  starError: string | null;
  renameError: string | null;
  deleteError: string | null;
}

export function VaultRowInfo({ doc, starError, renameError, deleteError }: VaultRowInfoProps) {
  const displayError = starError ?? renameError ?? deleteError;

  return (
    <div className="flex min-w-0 items-start gap-3">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-primary/10 to-primary/5 shadow-sm">
        <FileText className="h-5 w-5 text-primary" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3
            className="truncate text-sm font-semibold sm:text-base"
            title={doc.title}
          >
            {doc.title}
          </h3>
          <Badge variant="secondary" className="text-[10px] border-0 bg-primary/5 text-primary">
            {getFileTypeLabel(doc.mime_type ?? "")}
          </Badge>
          {doc.is_starred && (
            <Badge
              variant="outline"
              className="border-amber-500/30 bg-amber-500/5 text-[10px] text-amber-600 dark:text-amber-400"
            >
              <Star className="mr-1 h-3 w-3 fill-amber-500" />
              Starred
            </Badge>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span>{formatBytes(doc.file_size ?? 0)}</span>
          <span aria-hidden="true" className="text-border">&bull;</span>
          <span>{formatDate(doc.created_at)}</span>
        </div>
        {displayError && (
          <p role="alert" className="mt-2 text-xs text-destructive">
            {displayError}
          </p>
        )}
      </div>
    </div>
  );
}
