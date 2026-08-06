import { truncateForModel } from "@/lib/workspace/context";
import type { WorkspaceDocument } from "@/types/workspace";

export function buildDocumentContextClient(doc: WorkspaceDocument): string {
  if (!doc || !doc.extractedText) {
    return "";
  }

  const { text, truncated } = truncateForModel(doc.extractedText);

  const truncationNote = truncated
    ? `\n\n[Note: Source text was truncated from ${doc.sourceChars.toLocaleString()} characters to fit the model's context window.]`
    : "";

  return `--- DOCUMENT: ${doc.name} ---\n${text}${truncationNote}\n--- END DOCUMENT ---`;
}
