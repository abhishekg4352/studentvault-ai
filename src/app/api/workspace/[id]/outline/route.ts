import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DocumentManager } from "@/lib/workspace/document";
import { buildDocumentOutline } from "@/lib/workspace/outline";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const doc = await DocumentManager.shared.load(id);
  if (!doc || doc.userId !== user.id) return jsonError("Not found", 404);

  return jsonOk(buildDocumentOutline(doc));
}
