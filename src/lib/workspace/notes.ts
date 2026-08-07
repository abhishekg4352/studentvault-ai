import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { WorkspaceNote } from "@/lib/supabase/types";

// ============================================================================
// Smart Notes — personal, AI-generated, pinned and markdown notes attached to
// a document workspace.
// ============================================================================

export type NoteKind = "personal" | "ai" | "pinned" | "markdown";

export interface NoteInput {
  title?: string;
  content?: string;
  kind?: NoteKind;
  color?: string | null;
}

function normalizeKind(kind: unknown): NoteKind {
  const k = String(kind ?? "personal");
  return ["personal", "ai", "pinned", "markdown"].includes(k)
    ? (k as NoteKind)
    : "personal";
}

export async function listNotes(
  userId: string,
  documentId: string
): Promise<WorkspaceNote[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_notes")
    .select("*")
    .eq("user_id", userId)
    .eq("document_id", documentId)
    .order("updated_at", { ascending: false });

  if (error || !data) return [];
  return data as WorkspaceNote[];
}

export async function createNote(
  userId: string,
  documentId: string,
  input: NoteInput
): Promise<WorkspaceNote | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_notes")
    .insert({
      user_id: userId,
      document_id: documentId,
      title: input.title?.trim() || "Untitled note",
      content: input.content ?? "",
      kind: normalizeKind(input.kind),
      color: input.color ?? null,
    })
    .select("*")
    .single<WorkspaceNote>();

  if (error || !data) return null;
  return data;
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: NoteInput
): Promise<WorkspaceNote | null> {
  const supabase = await createClient();
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title.trim() || "Untitled note";
  if (input.content !== undefined) patch.content = input.content;
  if (input.kind !== undefined) patch.kind = normalizeKind(input.kind);
  if (input.color !== undefined) patch.color = input.color;

  const { data, error } = await supabase
    .from("workspace_notes")
    .update(patch)
    .eq("id", noteId)
    .eq("user_id", userId)
    .select("*")
    .single<WorkspaceNote>();

  if (error || !data) return null;
  return data;
}

export async function deleteNote(
  userId: string,
  noteId: string
): Promise<boolean> {
  const supabase = await createClient();
  // .select() makes the delete report which rows it removed. Without it
  // Postgres reports no error when nothing matched, so deleting a row that
  // does not exist — or belongs to someone else — looked like success and the
  // caller's "not found" branch was unreachable.
  const { data, error } = await supabase
    .from("workspace_notes")
    .delete()
    .eq("id", noteId)
    .eq("user_id", userId)
    .select("id");

  return !error && (data?.length ?? 0) > 0;
}
