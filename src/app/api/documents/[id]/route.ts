import { NextRequest } from "next/server";

import {
  assertDocumentOwner,
  authenticateVaultRequest,
  jsonError,
  jsonOk,
} from "@/lib/vault/ownership";
import {
  renameDocument,
  softDeleteDocument,
} from "@/lib/vault/documents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface PatchBody {
  name?: unknown;
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const auth = await authenticateVaultRequest();
  if (!auth.ok) return jsonError(auth.error, auth.status);

  const { id } = await params;
  const owned = await assertDocumentOwner(id, auth.userId);
  if (!owned.ok) return jsonError(owned.error, owned.status);

  let raw: PatchBody;
  try {
    raw = (await req.json()) as PatchBody;
  } catch {
    return jsonError("Invalid JSON body", 400);
  }

  const result = await renameDocument({
    documentId: owned.document.id,
    userId: auth.userId,
    rawName: raw.name,
  });

  if (!result.ok || !result.document) {
    return jsonError(result.error ?? "Rename failed", 400);
  }

  return jsonOk({ document: result.document });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const auth = await authenticateVaultRequest();
  if (!auth.ok) return jsonError(auth.error, auth.status);

  const { id } = await params;
  const owned = await assertDocumentOwner(id, auth.userId);
  if (!owned.ok) return jsonError(owned.error, owned.status);

  const result = await softDeleteDocument({
    documentId: owned.document.id,
    userId: auth.userId,
  });

  if (!result.ok || !result.deleted) {
    return jsonError(result.error ?? "Delete failed", 500);
  }

  return jsonOk({
    deleted: result.deleted,
    storageRemoved: false,
    note: "Soft delete scheduled. Storage and AI cache cleanup runs on schedule.",
  });
}
