import { NextRequest } from "next/server";

import {
  assertDocumentOwner,
  authenticateVaultRequest,
  jsonError,
  jsonOk,
} from "@/lib/vault/ownership";
import { toggleStar } from "@/lib/vault/documents";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface StarBody {
  is_starred?: unknown;
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const auth = await authenticateVaultRequest();
  if (!auth.ok) return jsonError(auth.error, auth.status);

  const { id } = await params;
  const owned = await assertDocumentOwner(id, auth.userId);
  if (!owned.ok) return jsonError(owned.error, owned.status);

  let desiredState: boolean | undefined;
  try {
    const raw = (await req.json()) as StarBody;
    if (typeof raw.is_starred === "boolean") {
      desiredState = raw.is_starred;
    }
  } catch {
    desiredState = undefined;
  }

  const result = await toggleStar({
    documentId: owned.document.id,
    userId: auth.userId,
    desiredState,
  });

  if (!result.ok || typeof result.is_starred !== "boolean") {
    return jsonError(result.error ?? "Star update failed", 500);
  }

  return jsonOk({ is_starred: result.is_starred });
}
