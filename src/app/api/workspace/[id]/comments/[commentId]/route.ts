import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { deleteComment } from "@/lib/workspace/comments";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string; commentId: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { commentId } = await params;
  const ok = await deleteComment(user.id, commentId);
  if (!ok) return jsonError("Comment not found", 404);
  return jsonOk({ deleted: true });
}
