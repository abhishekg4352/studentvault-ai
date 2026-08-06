import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { WorkspaceProgress } from "@/lib/supabase/types";

// ============================================================================
// Workspace learning progress — pages read, study time, quiz score,
// flashcards completed, confidence and reading speed, per document.
// ============================================================================

export interface ProgressInput {
  pagesRead?: number;
  timeSpentSeconds?: number;
  topicsCompleted?: string[];
  quizBestScore?: number | null;
  flashcardsCompleted?: number;
  confidenceScore?: number;
  readingSpeedWpm?: number | null;
  lastPosition?: number | null;
}

export async function getProgress(
  userId: string,
  documentId: string
): Promise<WorkspaceProgress | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("document_id", documentId)
    .maybeSingle<WorkspaceProgress>();
  if (error || !data) return null;
  return data;
}

export async function upsertProgress(
  userId: string,
  documentId: string,
  input: ProgressInput
): Promise<WorkspaceProgress | null> {
  const supabase = await createClient();

  const { data: existing } = await supabase
    .from("workspace_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("document_id", documentId)
    .maybeSingle<WorkspaceProgress>();

  const patch: Record<string, unknown> = { user_id: userId, document_id: documentId };

  if (existing) {
    patch.pages_read = input.pagesRead ?? existing.pages_read;
    patch.time_spent_seconds =
      (existing.time_spent_seconds ?? 0) + (input.timeSpentSeconds ?? 0);
    patch.topics_completed = [
      ...new Set([
        ...(existing.topics_completed ?? []),
        ...(input.topicsCompleted ?? []),
      ]),
    ];
    if (input.quizBestScore !== undefined) {
      patch.quiz_best_score = Math.max(
        existing.quiz_best_score ?? 0,
        input.quizBestScore ?? 0
      );
    }
    if (input.flashcardsCompleted !== undefined) {
      patch.flashcards_completed = Math.max(
        existing.flashcards_completed ?? 0,
        input.flashcardsCompleted
      );
    }
    if (input.confidenceScore !== undefined) {
      patch.confidence_score = input.confidenceScore;
    }
    if (input.readingSpeedWpm !== undefined) {
      patch.reading_speed_wpm = input.readingSpeedWpm;
    }
    if (input.lastPosition !== undefined) {
      patch.last_position = input.lastPosition;
    }

    const { data, error } = await supabase
      .from("workspace_progress")
      .update(patch)
      .eq("id", existing.id)
      .select("*")
      .single<WorkspaceProgress>();
    if (error || !data) return null;
    return data;
  }

  const { data, error } = await supabase
    .from("workspace_progress")
    .insert({
      user_id: userId,
      document_id: documentId,
      pages_read: input.pagesRead ?? 0,
      time_spent_seconds: input.timeSpentSeconds ?? 0,
      topics_completed: input.topicsCompleted ?? [],
      quiz_best_score: input.quizBestScore ?? null,
      flashcards_completed: input.flashcardsCompleted ?? 0,
      confidence_score: input.confidenceScore ?? 0,
      reading_speed_wpm: input.readingSpeedWpm ?? null,
      last_position: input.lastPosition ?? null,
    })
    .select("*")
    .single<WorkspaceProgress>();

  if (error || !data) return null;
  return data;
}

/** Mark a topic as completed (used when the reader scrolls past a section). */
export async function completeTopic(
  userId: string,
  documentId: string,
  topic: string
): Promise<void> {
  const current = await getProgress(userId, documentId);
  await upsertProgress(userId, documentId, {
    topicsCompleted: current?.topics_completed?.includes(topic)
      ? []
      : [topic],
  });
}
