import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { WorkspaceSession } from "@/lib/supabase/types";
import type { Json } from "@/lib/supabase/types";

// ============================================================================
// Workspace sessions — the multi-document mode. A session bundles several
// documents (notes + lab manual + PYQs + formula sheet) so the AI answers
// grounded in all of them at once.
// ============================================================================

export interface SessionInput {
  title?: string;
  documentIds?: string[];
  activeDocumentId?: string | null;
  settings?: Json;
}

export async function listSessions(userId: string): Promise<WorkspaceSession[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_sessions")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(20);

  if (error || !data) return [];
  return data as WorkspaceSession[];
}

export async function getSession(
  userId: string,
  sessionId: string
): Promise<WorkspaceSession | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", userId)
    .maybeSingle<WorkspaceSession>();
  if (error || !data) return null;
  return data;
}

export async function createSession(
  userId: string,
  input: SessionInput
): Promise<WorkspaceSession | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_sessions")
    .insert({
      user_id: userId,
      title: input.title?.trim() || "Study session",
      document_ids: input.documentIds ?? [],
      active_document_id: input.activeDocumentId ?? null,
      settings: input.settings ?? {},
    })
    .select("*")
    .single<WorkspaceSession>();

  if (error || !data) return null;
  return data;
}

export async function updateSession(
  userId: string,
  sessionId: string,
  input: SessionInput
): Promise<WorkspaceSession | null> {
  const supabase = await createClient();
  const patch: Record<string, unknown> = {};
  if (input.title !== undefined) patch.title = input.title.trim() || "Study session";
  if (input.documentIds !== undefined) patch.document_ids = input.documentIds;
  if (input.activeDocumentId !== undefined) {
    patch.active_document_id = input.activeDocumentId;
  }
  if (input.settings !== undefined) patch.settings = input.settings;

  const { data, error } = await supabase
    .from("workspace_sessions")
    .update(patch)
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select("*")
    .single<WorkspaceSession>();

  if (error || !data) return null;
  return data;
}

export async function deleteSession(
  userId: string,
  sessionId: string
): Promise<boolean> {
  const supabase = await createClient();
  // .select() makes the delete report which rows it removed. Without it
  // Postgres reports no error when nothing matched, so deleting a row that
  // does not exist — or belongs to someone else — looked like success and the
  // caller's "not found" branch was unreachable.
  const { data, error } = await supabase
    .from("workspace_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("user_id", userId)
    .select("id");

  return !error && (data?.length ?? 0) > 0;
}
