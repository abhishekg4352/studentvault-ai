import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { deleteAnnotation } from "@/lib/workspace/annotations";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; annotationId: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { annotationId } = await params;
  const ok = await deleteAnnotation(user.id, annotationId);
  if (!ok) return jsonError("Annotation not found", 404);
  return jsonOk({ deleted: true });
}
