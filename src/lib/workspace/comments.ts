import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { WorkspaceComment } from "@/lib/supabase/types";

// ============================================================================
// Workspace comments — real-time collaboration. Comments attach to a document
// (optionally a session and a parent thread) and are pushed to clients via a
// Supabase Realtime channel.
// ============================================================================

export interface CommentInput {
  documentId: string;
  sessionId?: string | null;
  parentId?: string | null;
  content: string;
  anchorText?: string | null;
}

export async function listComments(
  documentId: string
): Promise<WorkspaceComment[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_comments")
    .select("*")
    .eq("document_id", documentId)
    .order("created_at", { ascending: true });

  if (error || !data) return [];
  return data as WorkspaceComment[];
}

export async function createComment(
  userId: string,
  input: CommentInput
): Promise<WorkspaceComment | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_comments")
    .insert({
      user_id: userId,
      document_id: input.documentId,
      session_id: input.sessionId ?? null,
      parent_id: input.parentId ?? null,
      content: input.content.trim(),
      anchor_text: input.anchorText?.trim() || null,
    })
    .select("*")
    .single<WorkspaceComment>();

  if (error || !data) return null;
  return data;
}

export async function deleteComment(
  userId: string,
  commentId: string
): Promise<boolean> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", userId);
  return !error;
}
