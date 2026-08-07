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

/**
 * Whether the user may comment on a document.
 *
 * This is a business rule, not plumbing: the RLS insert policy on
 * workspace_comments only verifies the *author*, so it would happily accept a
 * comment against a document the caller cannot see. Commenting is allowed when
 * the document is theirs, or exposed to them as a shared resource.
 *
 * Kept in the domain service so every entry point — REST, server actions,
 * background jobs — enforces the same rule.
 */
export async function canComment(
  userId: string,
  documentId: string
): Promise<boolean> {
  const supabase = await createClient();

  const { data: owned } = await supabase
    .from("documents")
    .select("id")
    .eq("id", documentId)
    .eq("owner_id", userId)
    .maybeSingle();

  if (owned) return true;

  const { data: shared } = await supabase
    .from("resources")
    .select("id")
    .eq("document_id", documentId)
    .is("deleted_at", null)
    .or("share_scope.in.(public,class,university,friends)")
    .maybeSingle();

  return !!shared;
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
  // .select() makes the delete report which rows it removed. Without it
  // Postgres reports no error when nothing matched, so deleting a row that
  // does not exist — or belongs to someone else — looked like success and the
  // caller's "not found" branch was unreachable.
  const { data, error } = await supabase
    .from("workspace_comments")
    .delete()
    .eq("id", commentId)
    .eq("user_id", userId)
    .select("id");

  return !error && (data?.length ?? 0) > 0;
}
