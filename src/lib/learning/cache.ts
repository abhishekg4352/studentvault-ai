import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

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

export interface CachedLearningRow {
  id: string;
  document_id: string;
  user_id: string;
  action: LearningCacheAction;
  content: unknown;
  provider: string;
  model: string;
  created_at: string;
  updated_at: string;
}

async function getClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: { httpOnly?: boolean; maxAge?: number; path?: string; sameSite?: "lax" | "strict" | "none"; secure?: boolean } }[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // no-op
          }
        },
      },
    }
  );
}

export async function readLearningCache(
  documentId: string,
  userId: string,
  action: LearningCacheAction
): Promise<unknown | null> {
  try {
    const supabase = await getClient();
    const { data, error } = await supabase
      .from("workspace_outputs")
      .select("content")
      .eq("document_id", documentId)
      .eq("user_id", userId)
      .eq("action", action)
      .maybeSingle<{ content: unknown }>();
    if (error || !data) return null;
    return data.content ?? null;
  } catch {
    return null;
  }
}

export async function writeLearningCache(params: {
  documentId: string;
  userId: string;
  action: LearningCacheAction;
  content: unknown;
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
        content: params.content as never,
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
