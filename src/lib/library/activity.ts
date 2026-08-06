import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { BookmarkKind } from "@/lib/library/types";

// ============================================================================
// Smart Vault activity domain — views, bookmarks and reading progress.
// ============================================================================

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------

export async function recordView(
  userId: string,
  resourceId: string
): Promise<void> {
  const supabase = await createClient();

  await supabase.from("resource_views").insert({
    resource_id: resourceId,
    user_id: userId,
    viewed_at: new Date().toISOString(),
  });

  // Bump the denormalized counter (security-definer RPC so shared resources count too)
  try {
    await supabase.rpc("increment_resource_views", { p_resource_id: resourceId });
  } catch {
    // Ignore — view still recorded in resource_views.
  }
}

// ---------------------------------------------------------------------------
// Bookmarks (bookmark | favorite | pin | complete | archive)
// ---------------------------------------------------------------------------

export async function setBookmark(
  userId: string,
  resourceId: string,
  kind: BookmarkKind,
  active: boolean
): Promise<boolean> {
  const supabase = await createClient();

  if (active) {
    const { error } = await supabase.from("resource_bookmarks").upsert(
      {
        resource_id: resourceId,
        user_id: userId,
        kind,
      },
      { onConflict: "resource_id,user_id,kind" }
    );
    if (error) return false;

    // Mirror pin/archive/complete onto the resource row so cards can filter fast.
    if (kind === "pin" || kind === "archive" || kind === "complete") {
      const patch: Record<string, unknown> = {};
      if (kind === "pin") patch.is_pinned = true;
      if (kind === "archive") patch.is_archived = true;
      if (kind === "complete") patch.is_completed = true;
      await supabase
        .from("resources")
        .update(patch)
        .eq("id", resourceId)
        .eq("owner_id", userId);
    }
    return true;
  }

  const { error } = await supabase
    .from("resource_bookmarks")
    .delete()
    .eq("resource_id", resourceId)
    .eq("user_id", userId)
    .eq("kind", kind);
  if (error) return false;

  if (kind === "pin" || kind === "archive" || kind === "complete") {
    const patch: Record<string, unknown> = {};
    if (kind === "pin") patch.is_pinned = false;
    if (kind === "archive") patch.is_archived = false;
    if (kind === "complete") patch.is_completed = false;
    await supabase
      .from("resources")
      .update(patch)
      .eq("id", resourceId)
      .eq("owner_id", userId);
  }
  return true;
}

// ---------------------------------------------------------------------------
// Reading history / progress
// ---------------------------------------------------------------------------

export interface ProgressUpdate {
  pagesRead?: number;
  timeSpentSeconds?: number;
  completionPercentage?: number;
}

export async function updateReadingProgress(
  userId: string,
  resourceId: string,
  input: ProgressUpdate
): Promise<boolean> {
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("resource_history")
    .select("id, opened_count, time_spent_seconds, pages_read, completion_percentage")
    .eq("resource_id", resourceId)
    .eq("user_id", userId)
    .maybeSingle<{
      id: string;
      opened_count: number;
      time_spent_seconds: number;
      pages_read: number;
      completion_percentage: number;
    }>();

  if (existing) {
    const { error } = await supabase
      .from("resource_history")
      .update({
        last_opened_at: new Date().toISOString(),
        time_spent_seconds: existing.time_spent_seconds + (input.timeSpentSeconds ?? 0),
        pages_read: input.pagesRead ?? existing.pages_read,
        completion_percentage:
          input.completionPercentage ?? existing.completion_percentage,
      })
      .eq("id", existing.id);
    return !error;
  }

  const { error } = await supabase.from("resource_history").insert({
    resource_id: resourceId,
    user_id: userId,
    opened_count: 1,
    time_spent_seconds: input.timeSpentSeconds ?? 0,
    pages_read: input.pagesRead ?? 0,
    completion_percentage: input.completionPercentage ?? 0,
  });
  return !error;
}

export async function markOpened(userId: string, resourceId: string): Promise<void> {
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("resource_history")
    .select("id, opened_count")
    .eq("resource_id", resourceId)
    .eq("user_id", userId)
    .maybeSingle<{ id: string; opened_count: number }>();

  if (existing) {
    await supabase
      .from("resource_history")
      .update({
        last_opened_at: new Date().toISOString(),
        opened_count: existing.opened_count + 1,
      })
      .eq("id", existing.id);
  } else {
    await supabase.from("resource_history").insert({
      resource_id: resourceId,
      user_id: userId,
      opened_count: 1,
    });
  }
}

export async function getReadingHistory(
  userId: string,
  limit = 12
): Promise<{ resource_id: string; last_opened_at: string; completion_percentage: number }[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("resource_history")
    .select("resource_id, last_opened_at, completion_percentage")
    .eq("user_id", userId)
    .order("last_opened_at", { ascending: false })
    .limit(limit);
  return (data ?? []) as {
    resource_id: string;
    last_opened_at: string;
    completion_percentage: number;
  }[];
}
