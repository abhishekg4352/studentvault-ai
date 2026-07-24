import type { OwnedDocument } from "@/lib/vault/ownership";
import type { VaultRowContext } from "@/components/vault/useVaultRowActions";

export function getFileTypeLabel(mimeType: string): string {
  if (mimeType === "application/pdf") return "PDF";
  if (mimeType === "text/plain") return "TXT";
  if (mimeType === "text/markdown") return "MD";
  if (mimeType.startsWith("image/")) return "Image";
  if (mimeType.includes("word")) return "DOCX";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return "PPTX";
  return "File";
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  const units = ["B", "KB", "MB", "GB"];
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  const value = bytes / Math.pow(1024, exponent);
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`;
}

export function formatDate(iso: string): string {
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
