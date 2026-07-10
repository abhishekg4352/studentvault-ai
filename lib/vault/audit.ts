import "server-only";

export type VaultAuditAction =
  | "rename"
  | "delete"
  | "restore"
  | "star"
  | "download"
  | "view"
  | "upload"
  | "duplicate"
  | "move"
  | "share"
  | "archive"
  | "tag"
  | "permission_change";

export interface VaultAuditEvent {
  userId: string;
  documentId: string;
  action: VaultAuditAction;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

export function recordVaultAudit(event: VaultAuditEvent): void {
  const payload = {
    ...event,
    service: "vault",
    schemaVersion: 1,
  };

  if (process.env.NODE_ENV !== "production") {
    console.info("[vault.audit]", JSON.stringify(payload));
    return;
  }

  console.info(JSON.stringify({ level: "info", tag: "vault.audit", ...payload }));
}
