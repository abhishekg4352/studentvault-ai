import "server-only";

import { createClient } from "@/lib/supabase/server";
import { getProvider } from "@/lib/ai/providers";
import type { WorkspaceAction, WorkspaceDocument } from "@/types/workspace";

async function buildServerClient() {
  return createClient();
}

async function readCachedOutput(
  documentId: string,
  userId: string,
  action: WorkspaceAction
): Promise<unknown | null> {
  try {
    const supabase = await buildServerClient();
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

async function writeCachedOutput(params: {
  documentId: string;
  userId: string;
  action: WorkspaceAction;
  content: unknown;
  provider: string;
  model: string;
}): Promise<void> {
  try {
    const supabase = await buildServerClient();
    await supabase
      .from("workspace_outputs")
      .upsert(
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
    // Cache failures must never fail the request.
  }
}

export async function generateWithCache<T>(params: {
  doc: WorkspaceDocument;
  action: WorkspaceAction;
  regenerate: boolean;
  generate: (doc: WorkspaceDocument) => Promise<T>;
}): Promise<T> {
  const { doc, action, regenerate, generate } = params;

  if (!regenerate) {
    const cached = await readCachedOutput(doc.id, doc.userId, action);
    if (cached !== null && cached !== undefined) {
      return cached as T;
    }
  }

  const fresh = await generate(doc);

  const provider = await getProvider();
  const modelEnv = process.env.OLLAMA_MODEL ?? "unknown";

  void writeCachedOutput({
    documentId: doc.id,
    userId: doc.userId,
    action,
    content: fresh,
    provider: provider.id,
    model: modelEnv,
  });

  return fresh;
}
