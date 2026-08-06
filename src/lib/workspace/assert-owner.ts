import "server-only";

import { notFound } from "@/lib/api";
import { DocumentManager } from "@/lib/workspace/document";
import type { WorkspaceDocument } from "@/types/workspace";

/**
 * Loads a workspace document, or raises 404 unless the caller owns it.
 *
 * Every `/api/workspace/[id]/*` route needs exactly this, and hand-rolling it
 * per route is how one of them eventually forgets the owner check. Raising
 * `not_found` rather than `forbidden` keeps document ids non-enumerable.
 *
 * Lives in the workspace domain rather than `lib/api` so the infrastructure
 * layer stays free of domain imports.
 */
export async function assertOwnedDocument(
  documentId: string,
  userId: string
): Promise<WorkspaceDocument> {
  const doc = await DocumentManager.shared.load(documentId);

  // DocumentManager resolves against the caller's own session and RLS already
  // scopes the read; the explicit owner comparison is defence in depth, and it
  // is what keeps the rule visible at the call site.
  if (!doc || doc.userId !== userId) throw notFound();

  return doc;
}
