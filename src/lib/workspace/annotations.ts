import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { DocumentAnnotation } from "@/lib/supabase/types";

// ============================================================================
// Document annotations — text highlights and bookmarks inside the reader.
// ============================================================================

export type AnnotationKind = "highlight" | "bookmark" | "note";

export interface AnnotationInput {
  kind: AnnotationKind;
  startOffset: number;
  endOffset: number;
  selectedText?: string | null;
  note?: string | null;
  color?: string | null;
}

export async function listAnnotations(
  userId: string,
  documentId: string
): Promise<DocumentAnnotation[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("document_annotations")
    .select("*")
    .eq("user_id", userId)
    .eq("document_id", documentId)
    .order("start_offset", { ascending: true });

  if (error || !data) return [];
  return data as DocumentAnnotation[];
}

export async function createAnnotation(
  userId: string,
  documentId: string,
  input: AnnotationInput
): Promise<DocumentAnnotation | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("document_annotations")
    .insert({
      user_id: userId,
      document_id: documentId,
      kind: input.kind,
      start_offset: Math.max(0, Math.round(input.startOffset)),
      end_offset: Math.max(0, Math.round(input.endOffset)),
      selected_text: input.selectedText ?? null,
      note: input.note ?? null,
      color: input.color ?? null,
    })
    .select("*")
    .single<DocumentAnnotation>();

  if (error || !data) return null;
  return data;
}

export async function deleteAnnotation(
  userId: string,
  annotationId: string
): Promise<boolean> {
  const supabase = await createClient();
  // .select() makes the delete report which rows it removed. Without it
  // Postgres reports no error when nothing matched, so deleting a row that
  // does not exist — or belongs to someone else — looked like success and the
  // caller's "not found" branch was unreachable.
  const { data, error } = await supabase
    .from("document_annotations")
    .delete()
    .eq("id", annotationId)
    .eq("user_id", userId)
    .select("id");

  return !error && (data?.length ?? 0) > 0;
}

export async function updateAnnotationNote(
  userId: string,
  annotationId: string,
  note: string
): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("document_annotations")
    .update({ note })
    .eq("id", annotationId)
    .eq("user_id", userId);
  return !error;
}
