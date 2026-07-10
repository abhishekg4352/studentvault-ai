import { NextRequest } from "next/server";

import {
  assertDocumentOwner,
  authenticateVaultRequest,
  jsonError,
} from "@/lib/vault/ownership";
import { downloadDocument } from "@/lib/vault/documents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const auth = await authenticateVaultRequest();
  if (!auth.ok) return jsonError(auth.error, auth.status);

  const { id } = await params;
  const owned = await assertDocumentOwner(id, auth.userId);
  if (!owned.ok) return jsonError(owned.error, owned.status);

  const result = await downloadDocument({
    documentId: owned.document.id,
    userId: auth.userId,
  });

  if (!result.ok || !result.body || !result.filename) {
    return jsonError(result.error ?? "Download failed", 502);
  }

  const safeName = result.filename.replace(/"/g, "");

  return new Response(result.body, {
    status: 200,
    headers: {
      "Content-Type": result.mimeType || "application/octet-stream",
      "Content-Length": String(result.body.byteLength),
      "Content-Disposition": `attachment; filename="${safeName}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
