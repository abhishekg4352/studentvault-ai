import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DocumentManager } from "@/lib/workspace/document";
import { buildMindMap } from "@/lib/workspace/mindmap";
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

  const mindMap = await buildMindMap(doc);
  return jsonOk(mindMap);
}
