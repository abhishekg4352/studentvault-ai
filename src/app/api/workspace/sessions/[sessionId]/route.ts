import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import {
  updateSession,
  deleteSession,
  getSession,
  type SessionInput,
} from "@/lib/workspace/sessions";
import { jsonError, jsonOk } from "@/lib/response";
import type { Json } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { sessionId } = await params;
  const body = (await req.json().catch(() => ({}))) as Partial<SessionInput>;

  const session = await updateSession(user.id, sessionId, {
    title: typeof body.title === "string" ? body.title : undefined,
    documentIds: Array.isArray(body.documentIds)
      ? body.documentIds.filter((d): d is string => typeof d === "string")
      : undefined,
    activeDocumentId:
      typeof body.activeDocumentId === "string" ? body.activeDocumentId : undefined,
    settings: body.settings as Json | undefined,
  });

  if (!session) return jsonError("Session not found", 404);
  return jsonOk({ session });
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { sessionId } = await params;
  const existing = await getSession(user.id, sessionId);
  if (!existing) return jsonError("Session not found", 404);

  const ok = await deleteSession(user.id, sessionId);
  if (!ok) return jsonError("Failed to delete session", 500);
  return jsonOk({ deleted: true });
}
