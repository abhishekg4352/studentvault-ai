"use client";

import { useCallback, useState } from "react";

import type { OwnedDocument } from "@/lib/vault/ownership";
import type { VaultRowContext } from "@/components/vault/useVaultRowActions";

export function useDocumentOptimistic(initialDocuments: OwnedDocument[]) {
  const [documents, setDocuments] = useState<OwnedDocument[]>(initialDocuments);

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

  return {
    documents,
    applyOptimistic,
    rollbackOptimistic,
    confirmDelete,
    confirmRename,
    confirmStar,
  };
}
