import type { WorkspaceDocument } from "@/types/workspace";

export const WORKSPACE_CONTEXT_MAX_CHARS = 12000;

export function truncateForModel(
  text: string,
  maxChars: number = WORKSPACE_CONTEXT_MAX_CHARS
): { text: string; truncated: boolean } {
  if (!text) {
    return { text: "", truncated: false };
  }

  const cleaned = text.replace(/\s+\n/g, "\n").replace(/[ \t]{2,}/g, " ").trim();

  if (cleaned.length <= maxChars) {
    return { text: cleaned, truncated: false };
  }

  return { text: cleaned.slice(0, maxChars), truncated: true };
}

export function buildDocumentContext(doc: WorkspaceDocument): string {
  if (!doc || !doc.extractedText) {
    return "";
  }

  const { text, truncated } = truncateForModel(doc.extractedText);

  const truncationNote = truncated
    ? `\n\n[Note: Source text was truncated from ${doc.sourceChars.toLocaleString()} characters to fit the model's context window.]`
    : "";

  return `--- DOCUMENT: ${doc.name} ---\n${text}${truncationNote}\n--- END DOCUMENT ---`;
}
