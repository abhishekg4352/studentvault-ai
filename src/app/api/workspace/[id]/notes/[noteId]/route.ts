import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { updateNote, deleteNote, type NoteInput } from "@/lib/workspace/notes";
import { jsonError, jsonOk } from "@/lib/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteParams {
  params: Promise<{ id: string; noteId: string }>;
}

export async function PATCH(
  req: NextRequest,
  { params }: RouteParams
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { noteId } = await params;
  const body = (await req.json().catch(() => ({}))) as Partial<NoteInput>;

  const note = await updateNote(user.id, noteId, body);
  if (!note) return jsonError("Note not found", 404);
  return jsonOk({ note });
}

export async function DELETE(
  _req: NextRequest,
  { params }: RouteParams
): Promise<Response> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return jsonError("Unauthorized", 401);

  const { noteId } = await params;
  const ok = await deleteNote(user.id, noteId);
  if (!ok) return jsonError("Note not found", 404);
  return jsonOk({ deleted: true });
}
