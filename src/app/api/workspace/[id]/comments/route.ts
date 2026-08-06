import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listComments, createComment } from "@/lib/workspace/comments";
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
  const comments = await listComments(id);
  return jsonOk({ comments });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { id } = await params;
  const body = (await req.json().catch(() => ({}))) as {
    content?: unknown;
    parentId?: unknown;
    anchorText?: unknown;
    sessionId?: unknown;
  };

  if (typeof body.content !== "string" || !body.content.trim()) {
    return jsonError("content is required");
  }

  // The insert RLS policy only checks the author, so verify the document is
  // actually accessible (owned or shared) before allowing a comment.
  const { data: owned } = await supabase
    .from("documents")
    .select("id")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  const { data: shared } = owned
    ? { data: owned }
    : await supabase
        .from("resources")
        .select("id")
        .eq("document_id", id)
        .is("deleted_at", null)
        .or(`share_scope.in.(public,class,university,friends)`)
        .maybeSingle();
  if (!shared) {
    return jsonError("Document not accessible", 403);
  }

  const comment = await createComment(user.id, {
    documentId: id,
    sessionId: typeof body.sessionId === "string" ? body.sessionId : null,
    parentId: typeof body.parentId === "string" ? body.parentId : null,
    content: body.content,
    anchorText: typeof body.anchorText === "string" ? body.anchorText : null,
  });

  if (!comment) return jsonError("Failed to post comment", 500);
  return jsonOk({ comment });
}
