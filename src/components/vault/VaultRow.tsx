"use client";

import { memo, useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import { RenameDialog } from "@/components/vault/RenameDialog";
import { ConfirmDeleteDialog } from "@/components/vault/ConfirmDeleteDialog";
import { VaultRowInfo } from "@/components/vault/VaultRowInfo";
import { VaultRowActions } from "@/components/vault/VaultRowActions";
import {
  useVaultRowActions,
  type VaultRowContext,
} from "@/components/vault/useVaultRowActions";
import type { VaultRowProps } from "@/components/vault/vault-row-helpers";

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
        <div className="pointer-events-none absolute -right-16 -top-16 h-32 w-32 rounded-full bg-primary/[0.02] opacity-0 transition-opacity duration-500 group-hover:opacity-100" />

        <div className="relative flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <VaultRowInfo
            doc={doc}
            starError={starError}
            renameError={renameError}
            deleteError={deleteError}
          />

          <VaultRowActions
            doc={doc}
            isStarPending={isStarPending}
            isAnyPending={isAnyPending}
            onStarToggle={() => void handleStarToggle()}
            onRenameOpen={() => setRenameOpen(true)}
            onDeleteOpen={() => setDeleteOpen(true)}
          />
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

export type { VaultRowProps } from "@/components/vault/vault-row-helpers";
