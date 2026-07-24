import "server-only";

import { createClient } from "@/lib/supabase/server";
import type { Database, Json } from "@/lib/supabase/types";

type WorkspaceOutput = Database["public"]["Tables"]["workspace_outputs"]["Row"];

export type LearningCacheAction =
  | "summary"
  | "notes"
  | "questions"
  | "flashcards"
  | "learning_hub"
  | "key_concepts"
  | "learning_objectives"
  | "difficulty"
  | "revision_checklist"
  | "definitions"
  | "formulae"
  | "common_mistakes"
  | "memory_tricks";

async function getClient() {
  return createClient();
}

export async function readLearningCache(
  documentId: string,
  userId: string,
  action: LearningCacheAction
): Promise<Json | null> {
  try {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from("workspace_outputs")
      .select("content")
      .eq("document_id", documentId)
      .eq("user_id", userId)
      .eq("action", action)
      .maybeSingle<Pick<WorkspaceOutput, "content">>();
    if (error || !data) return null;
    return data.content;
  } catch {
    return null;
  }
}

export async function writeLearningCache(params: {
  documentId: string;
  userId: string;
  action: LearningCacheAction;
  content: Json;
  provider: string;
  model: string;
}): Promise<void> {
  try {
    const supabase = await getClient();
    await supabase.from("workspace_outputs").upsert(
      {
        document_id: params.documentId,
        user_id: params.userId,
        action: params.action,
        content: params.content,
        provider: params.provider,
        model: params.model,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "document_id,user_id,action" }
    );
  } catch {
    // Cache failures must never break a request.
  }
}
