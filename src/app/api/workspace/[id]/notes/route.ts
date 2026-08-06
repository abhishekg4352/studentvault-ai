import { NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listNotes, createNote, type NoteInput } from "@/lib/workspace/notes";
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
  const notes = await listNotes(user.id, id);
  return jsonOk({ notes });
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
  const body = (await req.json().catch(() => ({}))) as Partial<NoteInput>;

  const note = await createNote(user.id, id, {
    title: typeof body.title === "string" ? body.title : undefined,
    content: typeof body.content === "string" ? body.content : "",
    kind: body.kind,
    color: typeof body.color === "string" ? body.color : null,
  });

  if (!note) return jsonError("Failed to create note", 500);
  return jsonOk({ note });
}
