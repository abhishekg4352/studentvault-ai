"use client";

import { useMemo } from "react";

import { VaultRow } from "@/components/vault/VaultRow";
import { useDocumentOptimistic } from "@/components/vault/useDocumentOptimistic";
import type { OwnedDocument } from "@/lib/vault/ownership";

export interface VaultListClientProps {
  initialDocuments: OwnedDocument[];
}

export function VaultListClient({ initialDocuments }: VaultListClientProps) {
  const {
    documents,
    applyOptimistic,
    rollbackOptimistic,
    confirmDelete,
    confirmRename,
    confirmStar,
  } = useDocumentOptimistic(initialDocuments);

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
