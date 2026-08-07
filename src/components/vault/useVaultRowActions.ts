"use client";

import { useCallback, useState } from "react";

import type { OwnedDocument } from "@/types/vault";

export type VaultActionKind =
  | "rename"
  | "delete"
  | "star"
  | "download"
  | "preview";

export type VaultActionStatus = "idle" | "pending" | "success" | "error";

interface PendingState {
  status: VaultActionStatus;
  error: string | null;
}

const INITIAL: PendingState = { status: "idle", error: null };

export interface VaultRowContext {
  doc: OwnedDocument;
  previousName: string;
  previousIsStarred: boolean;
  actionKind: "rename" | "delete" | "star";
  /** Present when actionKind is "rename" */
  nextName?: string;
  phase: "apply" | "rollback";
}

export interface VaultRowHandlers {
  rename: (
    newName: string
  ) => Promise<{ ok: boolean; error?: string; name?: string }>;
  toggleStar: () => Promise<{ ok: boolean; error?: string; is_starred?: boolean }>;
  remove: () => Promise<{ ok: boolean; error?: string }>;
}

export interface UseVaultRowActionsApi {
  state: Record<VaultActionKind, PendingState>;
  isAnyPending: boolean;
  handlers: VaultRowHandlers;
  clearError: (kind: VaultActionKind) => void;
}

async function parseError(res: Response, fallback: string): Promise<string> {
  try {
    const body = (await res.json()) as { error?: string };
    return body.error ?? fallback;
  } catch {
    return fallback;
  }
}

export function useVaultRowActions(
  doc: OwnedDocument,
  onMutated: (ctx: VaultRowContext) => void
): UseVaultRowActionsApi {
  const [state, setState] = useState<Record<VaultActionKind, PendingState>>({
    rename: INITIAL,
    delete: INITIAL,
    star: INITIAL,
    download: INITIAL,
    preview: INITIAL,
  });

  const setKey = useCallback((kind: VaultActionKind, next: PendingState) => {
    setState((prev) => ({ ...prev, [kind]: next }));
  }, []);

  const clearError = useCallback(
    (kind: VaultActionKind) => setKey(kind, INITIAL),
    [setKey]
  );

  const rename = useCallback<VaultRowHandlers["rename"]>(
    async (newName) => {
      const previousName = doc.title;
      onMutated({ doc, previousName, previousIsStarred: doc.is_starred, actionKind: "rename", nextName: newName, phase: "apply" });
      setKey("rename", { status: "pending", error: null });

      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: newName }),
        });
        if (!res.ok) {
          const message = await parseError(res, "Failed to rename");
          onMutated({ doc, previousName, previousIsStarred: doc.is_starred, actionKind: "rename", phase: "rollback" });
          setKey("rename", { status: "error", error: message });
          return { ok: false, error: message };
        }
        const json = (await res.json()) as {
          ok: true;
          data: { document: { title: string } };
        };
        setKey("rename", { status: "success", error: null });
        return { ok: true, name: json.data.document.title };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        onMutated({ doc, previousName, previousIsStarred: doc.is_starred, actionKind: "rename", phase: "rollback" });
        setKey("rename", { status: "error", error: message });
        return { ok: false, error: message };
      }
    },
    [doc, onMutated, setKey]
  );

  const toggleStar = useCallback<VaultRowHandlers["toggleStar"]>(
    async () => {
      const previousIsStarred = doc.is_starred;
      onMutated({ doc, previousName: doc.title, previousIsStarred, actionKind: "star", phase: "apply" });
      setKey("star", { status: "pending", error: null });

      try {
        const res = await fetch(`/api/documents/${doc.id}/star`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
        if (!res.ok) {
          const message = await parseError(res, "Failed to update star");
          onMutated({ doc, previousName: doc.title, previousIsStarred, actionKind: "star", phase: "rollback" });
          setKey("star", { status: "error", error: message });
          return { ok: false, error: message };
        }
        const json = (await res.json()) as {
          ok: true;
          data: { is_starred: boolean };
        };
        setKey("star", { status: "success", error: null });
        return { ok: true, is_starred: json.data.is_starred };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        onMutated({ doc, previousName: doc.title, previousIsStarred, actionKind: "star", phase: "rollback" });
        setKey("star", { status: "error", error: message });
        return { ok: false, error: message };
      }
    },
    [doc, onMutated, setKey]
  );

  const remove = useCallback<VaultRowHandlers["remove"]>(
    async () => {
      const previousName = doc.title;
      const previousIsStarred = doc.is_starred;
      onMutated({ doc, previousName, previousIsStarred, actionKind: "delete", phase: "apply" });
      setKey("delete", { status: "pending", error: null });

      try {
        const res = await fetch(`/api/documents/${doc.id}`, {
          method: "DELETE",
        });
        if (!res.ok) {
          const message = await parseError(res, "Failed to delete");
          onMutated({ doc, previousName, previousIsStarred, actionKind: "delete", phase: "rollback" });
          setKey("delete", { status: "error", error: message });
          return { ok: false, error: message };
        }
        setKey("delete", { status: "success", error: null });
        return { ok: true };
      } catch (err) {
        const message = err instanceof Error ? err.message : "Unexpected error";
        onMutated({ doc, previousName, previousIsStarred, actionKind: "delete", phase: "rollback" });
        setKey("delete", { status: "error", error: message });
        return { ok: false, error: message };
      }
    },
    [doc, onMutated, setKey]
  );

  const isAnyPending = Object.values(state).some((s) => s.status === "pending");

  return {
    state,
    isAnyPending,
    handlers: { rename, toggleStar, remove },
    clearError,
  };
}
