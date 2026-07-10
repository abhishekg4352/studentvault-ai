"use client";

import { useCallback, useMemo, useState } from "react";

import { VaultRow } from "@/components/vault/VaultRow";
import type { OwnedDocument } from "@/lib/vault/ownership";
import type { VaultRowContext } from "@/components/vault/useVaultRowActions";

export interface VaultListClientProps {
  initialDocuments: OwnedDocument[];
}

export function VaultListClient({ initialDocuments }: VaultListClientProps) {
  const [documents, setDocuments] = useState<OwnedDocument[]>(initialDocuments);

  // Apply optimistic update based on action kind
  const applyOptimistic = useCallback((ctx: VaultRowContext) => {
    setDocuments((prev) =>
      prev.map((d) => {
        if (d.id !== ctx.doc.id) return d;
        switch (ctx.actionKind) {
          case "star":
            return { ...d, is_starred: !ctx.previousIsStarred };
          case "rename":
            return { ...d, title: ctx.nextName ?? d.title };
          case "delete":
            return d;
        }
      })
    );
  }, []);

  // Rollback optimistic update: revert to previous values
  const rollbackOptimistic = useCallback((ctx: VaultRowContext) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === ctx.doc.id
          ? { ...d, title: ctx.previousName, is_starred: ctx.previousIsStarred }
          : d
      )
    );
  }, []);

  const confirmDelete = useCallback((id: string) => {
    setDocuments((prev) => prev.filter((d) => d.id !== id));
  }, []);

  const confirmRename = useCallback((id: string, nextName: string) => {
    setDocuments((prev) =>
      prev.map((d) => (d.id === id ? { ...d, title: nextName } : d))
    );
  }, []);

  const confirmStar = useCallback((id: string, nextStarred: boolean) => {
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === id ? { ...d, is_starred: nextStarred } : d
      )
    );
  }, []);

  const rows = useMemo(
    () =>
      documents.map((doc) => (
        <VaultRow
          key={doc.id}
          doc={doc}
          onApplyOptimistic={applyOptimistic}
          onRollbackOptimistic={rollbackOptimistic}
          onConfirmedDelete={confirmDelete}
          onConfirmedRename={confirmRename}
          onConfirmedStar={confirmStar}
        />
      )),
    [
      documents,
      applyOptimistic,
      rollbackOptimistic,
      confirmDelete,
      confirmRename,
      confirmStar,
    ]
  );

  return (
    <div className="grid gap-3">
      {rows}
    </div>
  );
}
