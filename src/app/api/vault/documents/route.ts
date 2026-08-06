import { createClient } from "@/lib/supabase/server";
import { jsonError, jsonOk } from "@/lib/response";
import { logError } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/vault/documents
 * Lightweight document list used by the multi-document picker in the
 * AI Learning Workspace. Returns only the fields the picker needs.
 */
export async function GET(): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return jsonError("Unauthorized", 401);

    const { data, error } = await supabase
      .from("documents")
      .select("id, title, type, course, mime_type, created_at")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) return jsonError("Failed to load documents", 500);

    return jsonOk({ documents: data ?? [] });
  } catch (err) {
    logError("Vault.Documents.Get", err);
    return jsonError("Internal server error", 500);
  }
}
