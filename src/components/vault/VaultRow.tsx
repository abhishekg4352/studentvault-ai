"use client";

import { memo, useCallback, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Star,
  Download,
  Trash2,
  Pencil,
  Loader2,
  ExternalLink,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { OpenWorkspaceButton } from "@/components/vault/OpenWorkspaceButton";
import { RenameDialog } from "@/components/vault/RenameDialog";
import { ConfirmDeleteDialog } from "@/components/vault/ConfirmDeleteDialog";
import {
  useVaultRowActions,
  type VaultRowContext,
} from "@/components/vault/useVaultRowActions";
import type { OwnedDocument } from "@/lib/vault/ownership";

function getFileTypeLabel(mimeType: string): string {
  if (mimeType === "application/pdf") return "PDF";
  if (mimeType === "text/plain") return "TXT";
  if (mimeType === "text/markdown") return "MD";
  if (mimeType.startsWith("image/")) return "Image";
  if (mimeType.includes("word")) return "DOCX";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return "PPTX";
  return "File";
}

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

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso;
  }
}

export interface VaultRowProps {
  doc: OwnedDocument;
  onApplyOptimistic: (ctx: VaultRowContext) => void;
  onRollbackOptimistic: (ctx: VaultRowContext) => void;
  onConfirmedDelete: (id: string) => void;
  onConfirmedRename: (id: string, nextName: string) => void;
  onConfirmedStar: (id: string, nextStarred: boolean) => void;
}

function VaultRowImpl({
  doc,
  onApplyOptimistic,
  onRollbackOptimistic,
  onConfirmedDelete,
  onConfirmedRename,
  onConfirmedStar,
}: VaultRowProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const onMutated = useCallback(
    (ctx: VaultRowContext) => {
      if (ctx.phase === "apply") {
        onApplyOptimistic(ctx);
      } else {
        onRollbackOptimistic(ctx);
      }
    },
    [onApplyOptimistic, onRollbackOptimistic]
  );

  const { state, handlers } = useVaultRowActions(doc, onMutated);

  const handleRenameSubmit = useCallback(
    async (nextName: string) => {
      const result = await handlers.rename(nextName);
      if (result.ok && result.name) {
        onConfirmedRename(doc.id, result.name);
        return { ok: true };
      }
      return { ok: false, error: result.error };
    },
    [handlers, onConfirmedRename, doc.id]
  );

  const handleStarToggle = useCallback(async () => {
    const result = await handlers.toggleStar();
    if (result.ok && typeof result.is_starred === "boolean") {
      onConfirmedStar(doc.id, result.is_starred);
    }
  }, [handlers, onConfirmedStar, doc.id]);

  const handleDeleteConfirm = useCallback(async () => {
    const result = await handlers.remove();
    if (result.ok) {
      setDeleteOpen(false);
      onConfirmedDelete(doc.id);
    }
  }, [handlers, onConfirmedDelete, doc.id]);

  const starError = state.star.error;
  const renameError = state.rename.error;
  const deleteError = state.delete.error;
  const isStarPending = state.star.status === "pending";
  const isRenamePending = state.rename.status === "pending";
  const isDeletePending = state.delete.status === "pending";
  const isAnyPending = isStarPending || isRenamePending || isDeletePending;

  return (
    <>
      <div
        className={cn(
          "group relative overflow-hidden rounded-xl border border-border/40 bg-gradient-to-br from-background via-background to-muted/20 p-4 shadow-sm transition-all duration-200",
          !isAnyPending && "hover:border-border/60 hover:shadow-md hover:-translate-y-0.5",
          isAnyPending && "opacity-80"
        )}
        data-row-id={doc.id}
      >
        {/* Glossy hover effect */}
        <div className="pointer-events-none absolute -right-16 -top-16 h-32 w-32 rounded-full bg-primary/[0.02] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
                  {getFileTypeLabel(doc.mime_type)}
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
                <span>{formatBytes(doc.size_bytes)}</span>
                <span aria-hidden="true" className="text-border">&bull;</span>
                <span>{formatDate(doc.created_at)}</span>
              </div>
              {(starError || renameError || deleteError) && (
                <p
                  role="alert"
                  className="mt-2 text-xs text-destructive"
                >
                  {starError ?? renameError ?? deleteError}
                </p>
              )}
            </div>
          </div>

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
              onClick={() => void handleStarToggle()}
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
              onClick={() => setRenameOpen(true)}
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
              onClick={() => setDeleteOpen(true)}
              disabled={isAnyPending}
              aria-label="Delete document"
              title="Delete"
              className="rounded-lg text-destructive/70 hover:text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <RenameDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        currentName={doc.title}
        isPending={isRenamePending}
        errorMessage={renameError}
        onSubmit={handleRenameSubmit}
      />

      <ConfirmDeleteDialog
        open={deleteOpen}
        onOpenChange={(v) => {
          if (!isDeletePending) setDeleteOpen(v);
        }}
        documentName={doc.title}
        isPending={isDeletePending}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </>
  );
}

export const VaultRow = memo(VaultRowImpl);
VaultRow.displayName = "VaultRow";
