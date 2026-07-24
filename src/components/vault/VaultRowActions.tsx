"use client";

import Link from "next/link";
import {
  Star,
  Download,
  Trash2,
  Pencil,
  Loader2,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { OpenWorkspaceButton } from "@/components/vault/OpenWorkspaceButton";
import type { OwnedDocument } from "@/lib/vault/ownership";

interface VaultRowActionsProps {
  doc: OwnedDocument;
  isStarPending: boolean;
  isAnyPending: boolean;
  onStarToggle: () => void;
  onRenameOpen: () => void;
  onDeleteOpen: () => void;
}

export function VaultRowActions({
  doc,
  isStarPending,
  isAnyPending,
  onStarToggle,
  onRenameOpen,
  onDeleteOpen,
}: VaultRowActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1 sm:justify-end">
      <Button
        variant="ghost"
        size="sm"
        asChild
        aria-label="Preview document"
        title="Preview"
        className="rounded-lg hover:bg-accent/50"
      >
        <Link href={`/workspace/${doc.id}`}>
          <ExternalLink className="h-4 w-4" />
        </Link>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={onStarToggle}
        disabled={isStarPending}
        aria-label={doc.is_starred ? "Unstar document" : "Star document"}
        aria-pressed={doc.is_starred}
        title={doc.is_starred ? "Unstar" : "Star"}
        className={cn(
          "rounded-lg transition-all",
          doc.is_starred && "text-amber-600 hover:text-amber-700 hover:bg-amber-500/10"
        )}
      >
        {isStarPending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Star
            className={cn("h-4 w-4", doc.is_starred && "fill-current")}
          />
        )}
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={onRenameOpen}
        disabled={isAnyPending}
        aria-label="Rename document"
        title="Rename"
        className="rounded-lg hover:bg-accent/50"
      >
        <Pencil className="h-4 w-4" />
      </Button>

      <OpenWorkspaceButton documentId={doc.id} />

      <Button
        variant="ghost"
        size="sm"
        asChild
        aria-label="Download document"
        title="Download"
        className="rounded-lg hover:bg-accent/50"
      >
        <a
          href={`/api/documents/${doc.id}/download`}
          download={doc.title}
        >
          <Download className="h-4 w-4" />
        </a>
      </Button>

      <Button
        variant="ghost"
        size="sm"
        onClick={onDeleteOpen}
        disabled={isAnyPending}
        aria-label="Delete document"
        title="Delete"
        className="rounded-lg text-destructive/70 hover:text-destructive hover:bg-destructive/10"
      >
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
